import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { createReceiptNumber } from "@/lib/payment-utils";

export async function completeStripeSession(paymentToken: string, sessionId: string) {
  if (!process.env.STRIPE_SECRET_KEY) {
    return null;
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const payment = await prisma.payment.findUnique({ where: { paymentToken } });

  if (!payment || session.payment_status !== "paid") {
    return null;
  }

  const paidAmount = Number(payment.amountPaid) + (session.amount_total ?? 0) / 100;
  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      amountPaid: paidAmount,
      paidDate: new Date(),
      status: paidAmount >= Number(payment.amountDue) ? "paid" : "partial",
      paymentMethod: "Stripe Checkout",
      stripeCheckoutSessionId: session.id,
      stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id,
      transactionId: session.id,
      receiptNumber: payment.receiptNumber ?? createReceiptNumber()
    }
  });

  await prisma.notification.createMany({
    data: [
      {
        tenantId: payment.tenantId,
        propertyId: payment.propertyId,
        leaseId: payment.leaseId,
        channel: "payment-placeholder",
        subject: "Payment received",
        body: `Payment ID: ${payment.id}\nStripe Checkout session ${session.id} was paid.`,
        status: "sent"
      },
      {
        tenantId: payment.tenantId,
        propertyId: payment.propertyId,
        leaseId: payment.leaseId,
        channel: "payment-placeholder",
        subject: "Receipt ready",
        body: `Payment ID: ${payment.id}\nReceipt ${updated.receiptNumber} is ready.`,
        status: "pending"
      }
    ]
  });

  return updated;
}
