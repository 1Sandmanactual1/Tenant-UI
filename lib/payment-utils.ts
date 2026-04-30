import crypto from "crypto";
import { PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export function remainingBalance(amountDue: Prisma.Decimal | number | string, amountPaid: Prisma.Decimal | number | string) {
  return Math.max(0, Number(amountDue) - Number(amountPaid));
}

export function statusForAmounts(amountDue: number, amountPaid: number, fallback: PaymentStatus): PaymentStatus {
  if (amountPaid >= amountDue) {
    return "paid";
  }

  if (amountPaid > 0 && amountPaid < amountDue) {
    return "partial";
  }

  return fallback;
}

export async function createPaymentToken() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const paymentToken = crypto.randomBytes(32).toString("hex");
    const existing = await prisma.payment.findUnique({ where: { paymentToken } });

    if (!existing) {
      return paymentToken;
    }
  }

  throw new Error("Unable to create a unique payment token.");
}

export function createReceiptNumber() {
  return `R-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}
