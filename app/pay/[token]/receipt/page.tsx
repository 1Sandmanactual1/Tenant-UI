import { notFound } from "next/navigation";
import { currency, date, label } from "@/lib/format";
import { remainingBalance } from "@/lib/payment-utils";
import { prisma } from "@/lib/prisma";

export default async function ReceiptPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const payment = await prisma.payment.findUnique({ where: { paymentToken: token }, include: { tenant: true, property: true, lease: true } });
  if (!payment || payment.status !== "paid") notFound();
  return (
    <div className="mx-auto max-w-3xl rounded-md border border-slate-200 bg-white p-6">
      <h1 className="text-2xl font-semibold text-slate-950">Payment Receipt</h1>
      <dl className="mt-5 grid gap-4 md:grid-cols-2">
        <div><dt className="text-xs font-medium uppercase text-slate-500">Receipt number</dt><dd>{payment.receiptNumber}</dd></div>
        <div><dt className="text-xs font-medium uppercase text-slate-500">Tenant</dt><dd>{payment.tenant.firstName} {payment.tenant.lastName}</dd></div>
        <div><dt className="text-xs font-medium uppercase text-slate-500">Property</dt><dd>{payment.property.address}</dd></div>
        <div><dt className="text-xs font-medium uppercase text-slate-500">Lease</dt><dd>{date(payment.lease.leaseStartDate)} to {date(payment.lease.leaseEndDate)}</dd></div>
        <div><dt className="text-xs font-medium uppercase text-slate-500">Amount paid</dt><dd>{currency(payment.amountPaid)}</dd></div>
        <div><dt className="text-xs font-medium uppercase text-slate-500">Payment date</dt><dd>{payment.paidDate ? date(payment.paidDate) : "Not recorded"}</dd></div>
        <div><dt className="text-xs font-medium uppercase text-slate-500">Method</dt><dd>{payment.paymentMethod}</dd></div>
        <div><dt className="text-xs font-medium uppercase text-slate-500">Transaction</dt><dd className="break-all">{payment.transactionId ?? payment.stripeCheckoutSessionId}</dd></div>
        <div><dt className="text-xs font-medium uppercase text-slate-500">Status</dt><dd>{label(payment.status)}</dd></div>
        <div><dt className="text-xs font-medium uppercase text-slate-500">Remaining balance</dt><dd>{currency(remainingBalance(payment.amountDue, payment.amountPaid))}</dd></div>
      </dl>
    </div>
  );
}
