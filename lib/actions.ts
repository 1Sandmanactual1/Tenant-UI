"use server";

import {
  ContactMethod,
  LeaseStatus,
  PropertyStatus,
  RenewalStatus,
  TenantStatus,
  TicketStatus,
  TicketUrgency
} from "@prisma/client";
import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getRenewalUrl } from "@/lib/app-url";
import { prisma } from "@/lib/prisma";
import { normalizePhoneNumber } from "@/lib/phone";
import { sendRenewalEmail, sendRenewalSms } from "@/lib/renewal-sender";

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function requiredText(formData: FormData, key: string) {
  const value = text(formData, key);
  if (!value) {
    throw new Error(`${key} is required`);
  }
  return value;
}

function money(formData: FormData, key: string) {
  const value = Number(requiredText(formData, key));
  if (!Number.isFinite(value)) {
    throw new Error(`${key} must be a valid amount`);
  }
  return value;
}

function dateValue(formData: FormData, key: string) {
  const value = requiredText(formData, key);
  return new Date(`${value}T00:00:00`);
}

async function createTicketNumber() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const ticketNumber = `MT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const existing = await prisma.maintenanceTicket.findUnique({ where: { ticketNumber } });

    if (!existing) {
      return ticketNumber;
    }
  }

  throw new Error("Unable to create a unique ticket number.");
}

async function createRenewalToken() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const renewalToken = crypto.randomBytes(32).toString("hex");
    const existing = await prisma.lease.findUnique({ where: { renewalToken } });

    if (!existing) {
      return renewalToken;
    }
  }

  throw new Error("Unable to create a unique renewal token.");
}

function validateRenewalSlug(value: string) {
  const renewalToken = value.trim();

  if (!renewalToken) {
    throw new Error("Renewal link value is required.");
  }

  if (!/^[A-Za-z0-9_-]+$/.test(renewalToken)) {
    throw new Error("Use only letters, numbers, hyphens, and underscores. Spaces and special characters are not allowed.");
  }

  return renewalToken;
}

async function assertActiveTenantPhoneIsUnique(normalizedPhoneNumber: string, tenantId?: string) {
  const tenant = await prisma.tenant.findFirst({
    where: {
      normalizedPhoneNumber,
      status: "active",
      ...(tenantId ? { NOT: { id: tenantId } } : {})
    }
  });

  if (tenant) {
    throw new Error("An active tenant already exists with this normalized phone number.");
  }
}

export async function createProperty(formData: FormData) {
  await prisma.property.create({
    data: {
      address: requiredText(formData, "address"),
      unitNumber: text(formData, "unitNumber"),
      city: requiredText(formData, "city"),
      state: requiredText(formData, "state"),
      zipCode: requiredText(formData, "zipCode"),
      propertyType: requiredText(formData, "propertyType"),
      status: requiredText(formData, "status") as PropertyStatus,
      notes: text(formData, "notes")
    }
  });

  revalidatePath("/properties");
  revalidatePath("/dashboard");
  redirect("/properties");
}

export async function updateProperty(id: string, formData: FormData) {
  await prisma.property.update({
    where: { id },
    data: {
      address: requiredText(formData, "address"),
      unitNumber: text(formData, "unitNumber"),
      city: requiredText(formData, "city"),
      state: requiredText(formData, "state"),
      zipCode: requiredText(formData, "zipCode"),
      propertyType: requiredText(formData, "propertyType"),
      status: requiredText(formData, "status") as PropertyStatus,
      notes: text(formData, "notes")
    }
  });

  revalidatePath("/properties");
  revalidatePath("/dashboard");
  redirect("/properties");
}

export async function createTenant(formData: FormData) {
  const phoneNumber = requiredText(formData, "phoneNumber");
  const normalizedPhoneNumber = normalizePhoneNumber(phoneNumber);
  const status = requiredText(formData, "status") as TenantStatus;

  if (status === "active") {
    await assertActiveTenantPhoneIsUnique(normalizedPhoneNumber);
  }

  await prisma.tenant.create({
    data: {
      firstName: requiredText(formData, "firstName"),
      lastName: requiredText(formData, "lastName"),
      phoneNumber,
      normalizedPhoneNumber,
      email: requiredText(formData, "email"),
      emergencyContactName: text(formData, "emergencyContactName"),
      emergencyContactPhone: text(formData, "emergencyContactPhone"),
      currentPropertyId: text(formData, "currentPropertyId"),
      status,
      notes: text(formData, "notes")
    }
  });

  revalidatePath("/tenants");
  revalidatePath("/dashboard");
  redirect("/tenants");
}

export async function updateTenant(id: string, formData: FormData) {
  const phoneNumber = requiredText(formData, "phoneNumber");
  const normalizedPhoneNumber = normalizePhoneNumber(phoneNumber);
  const status = requiredText(formData, "status") as TenantStatus;

  if (status === "active") {
    await assertActiveTenantPhoneIsUnique(normalizedPhoneNumber, id);
  }

  await prisma.tenant.update({
    where: { id },
    data: {
      firstName: requiredText(formData, "firstName"),
      lastName: requiredText(formData, "lastName"),
      phoneNumber,
      normalizedPhoneNumber,
      email: requiredText(formData, "email"),
      emergencyContactName: text(formData, "emergencyContactName"),
      emergencyContactPhone: text(formData, "emergencyContactPhone"),
      currentPropertyId: text(formData, "currentPropertyId"),
      status,
      notes: text(formData, "notes")
    }
  });

  revalidatePath("/tenants");
  revalidatePath("/dashboard");
  redirect("/tenants");
}

export async function createLease(formData: FormData) {
  await prisma.lease.create({
    data: {
      tenantId: requiredText(formData, "tenantId"),
      propertyId: requiredText(formData, "propertyId"),
      leaseStartDate: dateValue(formData, "leaseStartDate"),
      leaseEndDate: dateValue(formData, "leaseEndDate"),
      monthlyRentAmount: money(formData, "monthlyRentAmount"),
      depositAmount: money(formData, "depositAmount"),
      status: requiredText(formData, "status") as LeaseStatus,
      signedLeaseDocumentUrl: text(formData, "signedLeaseDocumentUrl")
    }
  });

  revalidatePath("/leases");
  revalidatePath("/dashboard");
  redirect("/leases");
}

export async function updateLease(id: string, formData: FormData) {
  await prisma.lease.update({
    where: { id },
    data: {
      tenantId: requiredText(formData, "tenantId"),
      propertyId: requiredText(formData, "propertyId"),
      leaseStartDate: dateValue(formData, "leaseStartDate"),
      leaseEndDate: dateValue(formData, "leaseEndDate"),
      monthlyRentAmount: money(formData, "monthlyRentAmount"),
      depositAmount: money(formData, "depositAmount"),
      status: requiredText(formData, "status") as LeaseStatus,
      signedLeaseDocumentUrl: text(formData, "signedLeaseDocumentUrl")
    }
  });

  revalidatePath("/leases");
  revalidatePath("/dashboard");
  redirect("/leases");
}

export async function generateRenewalLink(id: string) {
  const lease = await prisma.lease.findUnique({
    where: { id },
    include: { tenant: true, property: true }
  });

  if (!lease) {
    throw new Error("Lease not found.");
  }

  const renewalToken = lease.renewalToken ?? (await createRenewalToken());
  const renewalUrl = getRenewalUrl(renewalToken);

  await prisma.lease.update({
    where: { id },
    data: {
      renewalToken,
      renewalStatus: lease.renewalStatus === "not_started" ? "offer_sent" : lease.renewalStatus
    }
  });

  await prisma.notification.create({
    data: {
      tenantId: lease.tenantId,
      propertyId: lease.propertyId,
      leaseId: lease.id,
      channel: "placeholder",
      subject: "Tenant renewal link message placeholder",
      body: `Future phase: send renewal link ${renewalUrl} to ${lease.tenant.firstName} ${lease.tenant.lastName}.`,
      status: "pending"
    }
  });

  await prisma.notification.create({
    data: {
      tenantId: lease.tenantId,
      propertyId: lease.propertyId,
      leaseId: lease.id,
      channel: "admin-placeholder",
      subject: "Admin lease expiring alert",
      body: `${lease.tenant.firstName} ${lease.tenant.lastName}'s lease at ${lease.property.address} is in the renewal workflow. Future phase: send this to admins.`,
      status: "pending"
    }
  });

  revalidatePath("/leases");
  revalidatePath("/leases/expiring");
  revalidatePath(`/leases/${id}/edit`);
  revalidatePath("/dashboard");
}

export async function updateRenewalSlug(id: string, formData: FormData) {
  let renewalToken: string;

  try {
    renewalToken = validateRenewalSlug(requiredText(formData, "renewalToken"));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update the renewal link.";
    redirect(`/leases/${id}/edit?renewalError=${encodeURIComponent(message)}`);
  }

  const existing = await prisma.lease.findFirst({
    where: {
      renewalToken,
      NOT: { id }
    },
    select: { id: true }
  });

  if (existing) {
    redirect(`/leases/${id}/edit?renewalError=${encodeURIComponent("That renewal link is already used by another lease.")}`);
  }

  await prisma.lease.update({
    where: { id },
    data: { renewalToken }
  });

  revalidatePath("/leases");
  revalidatePath("/leases/expiring");
  revalidatePath(`/leases/${id}/edit`);
  redirect(`/leases/${id}/edit?renewalSaved=1`);
}

export async function regenerateRenewalToken(id: string) {
  const renewalToken = await createRenewalToken();

  await prisma.lease.update({
    where: { id },
    data: { renewalToken }
  });

  revalidatePath("/leases");
  revalidatePath("/leases/expiring");
  revalidatePath(`/leases/${id}/edit`);
  redirect(`/leases/${id}/edit?renewalSaved=1`);
}

export async function markRenewalOfferSent(id: string) {
  const lease = await prisma.lease.findUnique({ where: { id } });

  if (!lease) {
    throw new Error("Lease not found.");
  }

  const renewalToken = lease.renewalToken ?? (await createRenewalToken());
  const renewalUrl = getRenewalUrl(renewalToken);

  await prisma.lease.update({
    where: { id },
    data: {
      renewalToken,
      renewalStatus: "offer_sent",
      renewalOfferSentAt: new Date()
    }
  });

  await prisma.notification.create({
    data: {
      tenantId: lease.tenantId,
      propertyId: lease.propertyId,
      leaseId: lease.id,
      channel: "placeholder",
      subject: "Tenant renewal offer sent placeholder",
      body: `Future phase: send renewal offer link ${renewalUrl}.`,
      status: "pending"
    }
  });

  revalidatePath("/leases");
  revalidatePath("/leases/expiring");
  revalidatePath(`/leases/${id}/edit`);
  revalidatePath("/dashboard");
}

export async function sendRenewalLink(id: string, formData: FormData) {
  const returnTo = text(formData, "returnTo") ?? "/leases/expiring";
  const lease = await prisma.lease.findUnique({
    where: { id },
    include: { tenant: true, property: true }
  });

  if (!lease) {
    throw new Error("Lease not found.");
  }

  const renewalToken = lease.renewalToken ?? (await createRenewalToken());
  const renewalUrl = getRenewalUrl(renewalToken);

  if (!lease.renewalToken) {
    await prisma.lease.update({
      where: { id },
      data: { renewalToken }
    });
  }

  const [emailResult, smsResult] = await Promise.all([sendRenewalEmail({ ...lease, renewalToken }, renewalUrl), sendRenewalSms({ ...lease, renewalToken }, renewalUrl)]);
  const sentAt = new Date();
  const sentSuccessfully = emailResult.status === "sent" || smsResult.status === "sent";

  await prisma.notification.createMany({
    data: [emailResult, smsResult].map((result) => ({
      tenantId: lease.tenantId,
      propertyId: lease.propertyId,
      leaseId: lease.id,
      channel: result.channel,
      subject: "Tenant renewal link",
      body: [
        `Notification type: tenant renewal link`,
        `Recipient type: tenant`,
        `Recipient: ${result.channel === "email" ? lease.tenant.email || "missing email" : lease.tenant.phoneNumber || "missing phone"}`,
        `Renewal URL: ${renewalUrl}`,
        `Result: ${result.detail}`,
        result.status === "sent" ? `Sent at: ${sentAt.toISOString()}` : ""
      ]
        .filter(Boolean)
        .join("\n"),
      status: result.status
    }))
  });

  if (sentSuccessfully) {
    await prisma.lease.update({
      where: { id },
      data: {
        renewalOfferSentAt: sentAt,
        renewalStatus: "offer_sent"
      }
    });
  }

  revalidatePath("/leases");
  revalidatePath("/leases/expiring");
  revalidatePath(`/leases/${id}/edit`);
  revalidatePath("/dashboard");

  const params = new URLSearchParams({
    sendLease: id,
    email: emailResult.status,
    emailDetail: emailResult.detail,
    sms: smsResult.status,
    smsDetail: smsResult.detail,
    renewalUrl,
    lastSent: sentSuccessfully ? sentAt.toISOString() : ""
  });

  redirect(`${returnTo}?${params.toString()}`);
}

export async function updateLeaseRenewal(id: string, formData: FormData) {
  await prisma.lease.update({
    where: { id },
    data: {
      renewalStatus: requiredText(formData, "renewalStatus") as RenewalStatus,
      adminRenewalNotes: text(formData, "adminRenewalNotes")
    }
  });

  revalidatePath("/leases");
  revalidatePath("/leases/expiring");
  revalidatePath(`/leases/${id}/edit`);
  revalidatePath("/dashboard");
}

export async function submitTenantRenewalDecision(token: string, formData: FormData) {
  const lease = await prisma.lease.findUnique({
    where: { renewalToken: token },
    include: { tenant: true, property: true }
  });

  if (!lease) {
    throw new Error("Invalid renewal link.");
  }

  const renewalStatus = requiredText(formData, "renewalStatus") as RenewalStatus;

  if (!["tenant_wants_to_renew", "tenant_wants_to_end", "tenant_requests_changes"].includes(renewalStatus)) {
    throw new Error("Invalid renewal decision.");
  }

  await prisma.lease.update({
    where: { id: lease.id },
    data: {
      renewalStatus,
      tenantResponseAt: new Date(),
      tenantRenewalNotes: text(formData, "tenantRenewalNotes")
    }
  });

  await prisma.notification.create({
    data: {
      tenantId: lease.tenantId,
      propertyId: lease.propertyId,
      leaseId: lease.id,
      channel: "placeholder",
      subject: "Tenant renewal response received",
      body: `${lease.tenant.firstName} ${lease.tenant.lastName} submitted a renewal decision for ${lease.property.address}. Future phase: notify admin by email/SMS.`,
      status: "pending"
    }
  });

  revalidatePath("/dashboard");
  revalidatePath("/leases");
  revalidatePath("/leases/expiring");
  revalidatePath(`/leases/${lease.id}/edit`);
  redirect(`/renew-lease/${token}?submitted=1`);
}

export async function updateMaintenanceTicket(id: string, formData: FormData) {
  let matchedTenantId = text(formData, "matchedTenantId");
  let matchedPropertyId = text(formData, "matchedPropertyId");
  const matchedLeaseId = text(formData, "matchedLeaseId");

  if (matchedLeaseId && (!matchedTenantId || !matchedPropertyId)) {
    const lease = await prisma.lease.findUnique({ where: { id: matchedLeaseId } });
    matchedTenantId = matchedTenantId ?? lease?.tenantId ?? null;
    matchedPropertyId = matchedPropertyId ?? lease?.propertyId ?? null;
  }

  if (matchedTenantId && !matchedPropertyId) {
    const tenant = await prisma.tenant.findUnique({ where: { id: matchedTenantId } });
    matchedPropertyId = tenant?.currentPropertyId ?? null;
  }

  const isManuallyMatched = Boolean(matchedTenantId || matchedPropertyId || matchedLeaseId);

  await prisma.maintenanceTicket.update({
    where: { id },
    data: {
      urgency: requiredText(formData, "urgency") as TicketUrgency,
      status: requiredText(formData, "status") as TicketStatus,
      adminNotes: text(formData, "adminNotes"),
      matchedTenantId,
      matchedPropertyId,
      matchedLeaseId,
      needsReview: !isManuallyMatched
    }
  });

  revalidatePath("/maintenance-tickets");
  revalidatePath(`/maintenance-tickets/${id}`);
  revalidatePath("/dashboard");
  redirect(`/maintenance-tickets/${id}`);
}

export async function createPublicMaintenanceRequest(formData: FormData) {
  if (text(formData, "companyWebsite")) {
    redirect("/maintenance-request/confirmation?ignored=1");
  }

  const submittedPhoneNumber = requiredText(formData, "submittedPhoneNumber");
  const issueCategory = requiredText(formData, "issueCategory");
  const issueDescription = requiredText(formData, "issueDescription");
  const urgency = requiredText(formData, "urgency") as TicketUrgency;
  const preferredContactMethod = requiredText(formData, "preferredContactMethod") as ContactMethod;
  const normalizedSubmittedPhoneNumber = normalizePhoneNumber(submittedPhoneNumber);

  const matchedTenant = await prisma.tenant.findFirst({
    where: {
      normalizedPhoneNumber: normalizedSubmittedPhoneNumber,
      status: "active"
    },
    include: {
      leases: {
        where: { status: "active" },
        orderBy: { leaseEndDate: "desc" },
        take: 1
      }
    }
  });

  const matchedLease = matchedTenant?.leases[0] ?? null;
  const matchedPropertyId = matchedLease?.propertyId ?? matchedTenant?.currentPropertyId ?? null;
  const ticketNumber = await createTicketNumber();
  const ticket = await prisma.maintenanceTicket.create({
    data: {
      ticketNumber,
      submittedPhoneNumber,
      normalizedSubmittedPhoneNumber,
      matchedTenantId: matchedTenant?.id ?? null,
      matchedPropertyId,
      matchedLeaseId: matchedLease?.id ?? null,
      needsReview: !matchedTenant,
      issueCategory,
      issueDescription,
      urgency,
      permissionToEnter: formData.get("permissionToEnter") === "yes",
      preferredContactMethod,
      status: "new"
    }
  });

  revalidatePath("/maintenance-tickets");
  revalidatePath("/dashboard");
  redirect(`/maintenance-request/confirmation?ticket=${encodeURIComponent(ticket.ticketNumber ?? ticket.id)}&matched=${matchedTenant ? "1" : "0"}`);
}
