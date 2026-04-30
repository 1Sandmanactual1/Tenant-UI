"use server";

import { PaymentStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Stripe from "stripe";
import { getAppBaseUrl, getPaymentUrl } from "@/lib/app-url";
import { prisma } from "@/lib/prisma";
import { createPaymentToken, createReceiptNumber, remainingBalance, statusForAmounts } from "@/lib/payment-utils";

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function requiredText(formData: FormData, key: string) {
  const value = text(formData, key);
  if (!value) throw new Error(`${key} is required`);
  return value;
}

function money(formData: FormData, key: string) {
  const value = Number(requiredText(formData, key));
  if (!Number.isFinite(value)) throw new Error(`${key} must be a valid amount`);
  return value;
}

function optionalMoney(formData: FormData, key: string) {
  const value = text(formData, key);
  if (!value) return 0;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`${key} must be a valid amount`);
  return parsed;
}

function dateValue(formData: FormData, key: string) {
  return new Date(`${requiredText(formData, key)}T00:00:00`);
}

async function notifyPayment(paymentId: string, subject: string, body: string, status: "pending" | "sent" | "failed" | "skipped" = "pending") {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) return;

  await prisma.notification.create({
    data: {
      tenantId: payment.tenantId,
      propertyId: payment.propertyId,
      leaseId: payment.leaseId,
      channel: "payment-placeholder",
      subject,
      body: `Payment ID: ${payment.id}\n${body}`,
      status
    }
  });
}

export async function createPayment(formData: FormData) {
  const lease = await prisma.lease.findUnique({ where: { id: requiredText(formData, "leaseId") } });
  if (!lease) throw new Error("Lease not found");
  const amountDue = money(formData, "amountDue");
  const amountPaid = optionalMoney(formData, "amountPaid");
  const requestedStatus = requiredText(formData, "status") as PaymentStatus;
  const status = statusForAmounts(amountDue, amountPaid, requestedStatus);
  const paymentToken = await createPaymentToken();

  const payment = await prisma.payment.create({
    data: {
      tenantId: lease.tenantId,
      propertyId: lease.propertyId,
      leaseId: lease.id,
      amountDue,
      amountPaid,
      dueDate: dateValue(formData, "dueDate"),
      paidDate: text(formData, "paidDate") ? dateValue(formData, "paidDate") : null,
      status,
      paymentMethod: text(formData, "paymentMethod"),
      transactionId: text(formData, "transactionId"),
      receiptNumber: status === "paid" ? text(formData, "receiptNumber") ?? createReceiptNumber() : text(formData, "receiptNumber"),
      paymentToken,
      notes: text(formData, "notes")
    }
  });

  await notifyPayment(payment.id, "Payment due created", `Payment due created. Tenant payment link: ${getPaymentUrl(paymentToken)}`);
  revalidatePath("/payments");
  revalidatePath("/dashboard");
  redirect(`/payments/${payment.id}`);
}

export async function updatePayment(id: string, formData: FormData) {
  const lease = await prisma.lease.findUnique({ where: { id: requiredText(formData, "leaseId") } });
  if (!lease) throw new Error("Lease not found");
  const amountDue = money(formData, "amountDue");
  const amountPaid = optionalMoney(formData, "amountPaid");
  const requestedStatus = requiredText(formData, "status") as PaymentStatus;
  const status = statusForAmounts(amountDue, amountPaid, requestedStatus);
  const existing = await prisma.payment.findUnique({ where: { id } });

  await prisma.payment.update({
    where: { id },
    data: {
      tenantId: lease.tenantId,
      propertyId: lease.propertyId,
      leaseId: lease.id,
      amountDue,
      amountPaid,
      dueDate: dateValue(formData, "dueDate"),
      paidDate: text(formData, "paidDate") ? dateValue(formData, "paidDate") : status === "paid" ? new Date() : null,
      status,
      paymentMethod: text(formData, "paymentMethod"),
      transactionId: text(formData, "transactionId"),
      receiptNumber: status === "paid" ? text(formData, "receiptNumber") ?? existing?.receiptNumber ?? createReceiptNumber() : text(formData, "receiptNumber"),
      notes: text(formData, "notes")
    }
  });

  if (status === "paid" && existing?.status !== "paid") {
    await notifyPayment(id, "Payment received", "Payment was marked paid and receipt is ready.", "pending");
    await notifyPayment(id, "Receipt ready", "Receipt is ready for tenant view.", "pending");
  }

  revalidatePath("/payments");
  revalidatePath(`/payments/${id}`);
  revalidatePath("/dashboard");
  redirect(`/payments/${id}`);
}

export async function generatePaymentLink(id: string) {
  const payment = await prisma.payment.findUnique({ where: { id } });
  if (!payment) throw new Error("Payment not found");
  const paymentToken = payment.paymentToken ?? (await createPaymentToken());
  await prisma.payment.update({ where: { id }, data: { paymentToken } });
  revalidatePath(`/payments/${id}`);
  revalidatePath("/payments");
}

export async function startStripeCheckout(token: string) {
  const payment = await prisma.payment.findUnique({ where: { paymentToken: token }, include: { tenant: true, property: true, lease: true } });
  if (!payment) throw new Error("Invalid payment link");
  const balance = remainingBalance(payment.amountDue, payment.amountPaid);
  if (balance <= 0) redirect(`/pay/${token}/receipt`);

  if (!process.env.STRIPE_SECRET_KEY) {
    redirect(`/pay/${token}?error=${encodeURIComponent("Stripe is not configured. Use development mock payment only outside production.")}`);
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: payment.tenant.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(balance * 100),
          product_data: { name: `Rent payment for ${payment.property.address}` }
        }
      }
    ],
    metadata: { paymentId: payment.id },
    success_url: `${getAppBaseUrl()}/pay/${token}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${getAppBaseUrl()}/pay/${token}/cancel`
  });

  await prisma.payment.update({ where: { id: payment.id }, data: { stripeCheckoutSessionId: session.id, paymentMethod: "Stripe Checkout" } });
  redirect(session.url ?? `/pay/${token}`);
}

export async function completeMockPayment(token: string) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Mock payments are disabled in production.");
  }

  const payment = await prisma.payment.findUnique({ where: { paymentToken: token } });
  if (!payment) throw new Error("Invalid payment link");
  const balance = remainingBalance(payment.amountDue, payment.amountPaid);
  const amountPaid = Number(payment.amountPaid) + balance;

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      amountPaid,
      paidDate: new Date(),
      status: "paid",
      paymentMethod: "Mock payment - development only",
      transactionId: `mock_${Date.now()}`,
      receiptNumber: payment.receiptNumber ?? createReceiptNumber()
    }
  });
  await notifyPayment(payment.id, "Payment received", "Development mock payment completed.", "sent");
  await notifyPayment(payment.id, "Receipt ready", "Receipt is ready for tenant view.", "pending");
  revalidatePath(`/pay/${token}`);
  revalidatePath("/payments");
  revalidatePath("/dashboard");
  redirect(`/pay/${token}/receipt`);
}
