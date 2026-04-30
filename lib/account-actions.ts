"use server";

import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

type MessageKind = "accountSaved" | "accountError" | "adminSaved" | "adminError";

function redirectWithMessage(path: string, kind: MessageKind, message: string): never {
  const params = new URLSearchParams({ [kind]: message });
  redirect(`${path}?${params.toString()}`);
}

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function normalizeEmail(email: string) {
  return email.toLowerCase().trim();
}

function validatePassword(password: string) {
  return password.length >= 8;
}

async function requireCurrentAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  const admin = await prisma.adminUser.findUnique({ where: { id: session.user.id } });
  if (!admin || admin.isDisabled) redirect("/login");

  return admin;
}

async function requireOwner() {
  const admin = await requireCurrentAdmin();
  if (admin.role !== "owner") redirect("/dashboard?unauthorized=administrators");
  return admin;
}

export async function updateOwnAccount(formData: FormData) {
  const currentAdmin = await requireCurrentAdmin();
  const name = getString(formData, "name");
  const email = normalizeEmail(getString(formData, "email"));

  if (!email || !email.includes("@")) {
    redirectWithMessage("/settings/account", "accountError", "Enter a valid email address.");
  }

  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (existing && existing.id !== currentAdmin.id) {
    redirectWithMessage("/settings/account", "accountError", "That email is already used by another administrator.");
  }

  await prisma.adminUser.update({
    where: { id: currentAdmin.id },
    data: { email, name: name || null }
  });

  redirectWithMessage("/settings/account", "accountSaved", "Account updated. Sign in again if you changed your email.");
}

export async function changeOwnPassword(formData: FormData) {
  const currentAdmin = await requireCurrentAdmin();
  const currentPassword = getString(formData, "currentPassword");
  const newPassword = getString(formData, "newPassword");
  const confirmPassword = getString(formData, "confirmPassword");

  if (!currentPassword || !newPassword || !confirmPassword) {
    redirectWithMessage("/settings/account", "accountError", "Complete all password fields.");
  }

  if (newPassword !== confirmPassword) {
    redirectWithMessage("/settings/account", "accountError", "New password and confirmation do not match.");
  }

  if (!validatePassword(newPassword)) {
    redirectWithMessage("/settings/account", "accountError", "New password must be at least 8 characters.");
  }

  const isCurrentPasswordValid = await bcrypt.compare(currentPassword, currentAdmin.passwordHash);
  if (!isCurrentPasswordValid) {
    redirectWithMessage("/settings/account", "accountError", "Current password is incorrect.");
  }

  await prisma.adminUser.update({
    where: { id: currentAdmin.id },
    data: { passwordHash: await bcrypt.hash(newPassword, 12) }
  });

  redirectWithMessage("/settings/account", "accountSaved", "Password updated.");
}

export async function createAdmin(formData: FormData) {
  await requireOwner();

  const name = getString(formData, "name");
  const email = normalizeEmail(getString(formData, "email"));
  const password = getString(formData, "password");

  if (!email || !email.includes("@")) {
    redirectWithMessage("/administrators", "adminError", "Enter a valid admin email address.");
  }

  if (!validatePassword(password)) {
    redirectWithMessage("/administrators", "adminError", "Admin password must be at least 8 characters.");
  }

  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (existing) {
    redirectWithMessage("/administrators", "adminError", "An administrator with that email already exists.");
  }

  await prisma.adminUser.create({
    data: {
      email,
      name: name || null,
      passwordHash: await bcrypt.hash(password, 12),
      role: "admin",
      isDisabled: false
    }
  });

  redirectWithMessage("/administrators", "adminSaved", "Admin created.");
}

export async function updateAdmin(adminId: string, formData: FormData) {
  await requireOwner();

  const target = await prisma.adminUser.findUnique({ where: { id: adminId } });
  if (!target || target.role === "owner") {
    redirectWithMessage("/administrators", "adminError", "Owner accounts cannot be edited here.");
  }

  const name = getString(formData, "name");
  const email = normalizeEmail(getString(formData, "email"));

  if (!email || !email.includes("@")) {
    redirectWithMessage("/administrators", "adminError", "Enter a valid admin email address.");
  }

  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (existing && existing.id !== adminId) {
    redirectWithMessage("/administrators", "adminError", "That email is already used by another administrator.");
  }

  await prisma.adminUser.update({
    where: { id: adminId },
    data: { email, name: name || null }
  });

  redirectWithMessage("/administrators", "adminSaved", "Admin updated.");
}

export async function resetAdminPassword(adminId: string, formData: FormData) {
  await requireOwner();

  const target = await prisma.adminUser.findUnique({ where: { id: adminId } });
  if (!target || target.role === "owner") {
    redirectWithMessage("/administrators", "adminError", "Owner passwords cannot be reset here.");
  }

  const password = getString(formData, "password");
  if (!validatePassword(password)) {
    redirectWithMessage("/administrators", "adminError", "New admin password must be at least 8 characters.");
  }

  await prisma.adminUser.update({
    where: { id: adminId },
    data: { passwordHash: await bcrypt.hash(password, 12) }
  });

  redirectWithMessage("/administrators", "adminSaved", "Admin password reset.");
}

export async function setAdminDisabled(adminId: string, isDisabled: boolean) {
  await requireOwner();

  const target = await prisma.adminUser.findUnique({ where: { id: adminId } });
  if (!target || target.role === "owner") {
    redirectWithMessage("/administrators", "adminError", "Owner accounts cannot be disabled.");
  }

  await prisma.adminUser.update({
    where: { id: adminId },
    data: { isDisabled }
  });

  redirectWithMessage("/administrators", "adminSaved", isDisabled ? "Admin disabled." : "Admin enabled.");
}

export async function deleteAdmin(adminId: string) {
  const currentOwner = await requireOwner();
  const target = await prisma.adminUser.findUnique({ where: { id: adminId } });

  if (!target || target.role === "owner" || target.id === currentOwner.id) {
    redirectWithMessage("/administrators", "adminError", "Owner accounts cannot be deleted.");
  }

  await prisma.adminUser.delete({ where: { id: adminId } });
  redirectWithMessage("/administrators", "adminSaved", "Admin deleted.");
}
