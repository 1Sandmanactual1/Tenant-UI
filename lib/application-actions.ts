"use server";

import { RentalApplicationStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTenantSetupUrl } from "@/lib/app-url";
import { normalizePhoneNumber } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { sendTenantSetupEmail, sendTenantSetupSms } from "@/lib/tenant-setup-sender";

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function requiredText(formData: FormData, key: string) {
  const value = text(formData, key);
  if (!value) throw new Error(`${key} is required`);
  return value;
}

function dateValue(formData: FormData, key: string) {
  return new Date(`${requiredText(formData, key)}T00:00:00`);
}

function optionalMoney(formData: FormData, key: string) {
  const value = text(formData, key);
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`${key} must be a valid amount`);
  return parsed;
}

async function createSetupToken() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const setupToken = crypto.randomBytes(32).toString("hex");
    const existing = await prisma.tenantUser.findUnique({ where: { setupToken } });
    if (!existing) return setupToken;
  }

  throw new Error("Unable to create a unique setup token.");
}

export async function submitRentalApplication(propertyId: string, formData: FormData) {
  const property = await prisma.property.findFirst({
    where: { id: propertyId, status: "vacant" },
    select: { id: true }
  });

  if (!property) {
    throw new Error("This property is not accepting public applications.");
  }

  const phone = requiredText(formData, "phone");
  const application = await prisma.rentalApplication.create({
    data: {
      propertyId,
      firstName: requiredText(formData, "firstName"),
      lastName: requiredText(formData, "lastName"),
      email: requiredText(formData, "email").toLowerCase(),
      phone,
      normalizedPhone: normalizePhoneNumber(phone),
      desiredMoveInDate: dateValue(formData, "desiredMoveInDate"),
      currentAddress: text(formData, "currentAddress"),
      monthlyIncome: optionalMoney(formData, "monthlyIncome"),
      employer: text(formData, "employer"),
      notes: text(formData, "notes"),
      status: "submitted"
    }
  });

  revalidatePath("/applications");
  redirect(`/apply/confirmation?application=${encodeURIComponent(application.id.slice(0, 8).toUpperCase())}`);
}

export async function updateApplicationStatus(applicationId: string, formData: FormData) {
  const status = requiredText(formData, "status") as RentalApplicationStatus;

  if (!["submitted", "reviewing", "needs_follow_up", "rejected"].includes(status)) {
    throw new Error("Unsupported application status update.");
  }

  await prisma.rentalApplication.update({
    where: { id: applicationId },
    data: {
      status,
      rejectedAt: status === "rejected" ? new Date() : null
    }
  });

  revalidatePath("/applications");
  revalidatePath(`/applications/${applicationId}`);
  redirect(`/applications/${applicationId}`);
}

export async function approveApplication(applicationId: string) {
  const application = await prisma.rentalApplication.findUnique({
    where: { id: applicationId },
    include: { property: true }
  });

  if (!application) throw new Error("Application not found.");

  const setupToken = await createSetupToken();
  const setupTokenExpiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14);
  const existingTenant = await prisma.tenant.findFirst({
    where: {
      OR: [
        { email: application.email },
        { normalizedPhoneNumber: application.normalizedPhone }
      ]
    }
  });

  const tenant = existingTenant
    ? await prisma.tenant.update({
        where: { id: existingTenant.id },
        data: {
          firstName: application.firstName,
          lastName: application.lastName,
          phoneNumber: application.phone,
          normalizedPhoneNumber: application.normalizedPhone,
          email: application.email,
          currentPropertyId: application.propertyId,
          status: "active"
        },
        include: { currentProperty: true }
      })
    : await prisma.tenant.create({
        data: {
          firstName: application.firstName,
          lastName: application.lastName,
          phoneNumber: application.phone,
          normalizedPhoneNumber: application.normalizedPhone,
          email: application.email,
          currentPropertyId: application.propertyId,
          status: "active",
          notes: `Created from rental application ${application.id}.`
        },
        include: { currentProperty: true }
      });

  await prisma.property.update({
    where: { id: application.propertyId },
    data: { status: "occupied" }
  });

  const existingTenantUser = await prisma.tenantUser.findFirst({
    where: { OR: [{ tenantId: tenant.id }, { email: tenant.email }] }
  });

  if (existingTenantUser) {
    await prisma.tenantUser.update({
      where: { id: existingTenantUser.id },
      data: {
        tenantId: tenant.id,
        email: tenant.email,
        name: `${tenant.firstName} ${tenant.lastName}`,
        status: "pending_setup",
        setupToken,
        setupTokenExpiresAt
      }
    });
  } else {
    await prisma.tenantUser.create({
      data: {
        tenantId: tenant.id,
        email: tenant.email,
        name: `${tenant.firstName} ${tenant.lastName}`,
        passwordHash: await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 12),
        status: "pending_setup",
        setupToken,
        setupTokenExpiresAt
      }
    });
  }

  await prisma.rentalApplication.update({
    where: { id: application.id },
    data: {
      status: "approved",
      approvalToken: setupToken,
      approvedAt: new Date(),
      rejectedAt: null,
      createdTenantId: tenant.id
    }
  });

  const setupUrl = getTenantSetupUrl(setupToken);
  const [emailResult, smsResult] = await Promise.all([
    sendTenantSetupEmail(tenant, setupUrl),
    sendTenantSetupSms(tenant, setupUrl)
  ]);
  const sentAt = new Date();

  await prisma.notification.createMany({
    data: [emailResult, smsResult].map((result) => ({
      tenantId: tenant.id,
      propertyId: application.propertyId,
      leaseId: null,
      channel: result.channel,
      subject: "Tenant account setup link",
      body: [
        "Notification type: tenant account setup link",
        "Recipient type: tenant",
        `Recipient: ${result.channel === "email" ? tenant.email : tenant.phoneNumber}`,
        `Setup URL: ${setupUrl}`,
        `Result: ${result.detail}`,
        result.status === "sent" ? `Sent at: ${sentAt.toISOString()}` : ""
      ].filter(Boolean).join("\n"),
      status: result.status
    }))
  });

  revalidatePath("/applications");
  revalidatePath(`/applications/${applicationId}`);
  revalidatePath("/tenants");
  revalidatePath("/properties");
  revalidatePath("/dashboard");

  const params = new URLSearchParams({
    setupUrl,
    email: emailResult.status,
    emailDetail: emailResult.detail,
    sms: smsResult.status,
    smsDetail: smsResult.detail
  });

  redirect(`/applications/${applicationId}?${params.toString()}`);
}

export async function completeTenantSetup(token: string, formData: FormData) {
  const password = requiredText(formData, "password");
  const confirmPassword = requiredText(formData, "confirmPassword");

  if (password.length < 8) throw new Error("Password must be at least 8 characters.");
  if (password !== confirmPassword) throw new Error("Passwords do not match.");

  const tenantUser = await prisma.tenantUser.findFirst({
    where: {
      setupToken: token,
      status: "pending_setup",
      setupTokenExpiresAt: { gt: new Date() }
    }
  });

  if (!tenantUser) {
    throw new Error("Invalid or expired setup link.");
  }

  await prisma.tenantUser.update({
    where: { id: tenantUser.id },
    data: {
      passwordHash: await bcrypt.hash(password, 12),
      status: "active",
      setupToken: null,
      setupTokenExpiresAt: null
    }
  });

  redirect("/login?tenant=1&setup=complete");
}
