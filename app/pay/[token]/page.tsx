import Link from "next/link";
import { notFound } from "next/navigation";
import { completeMockPayment, startStripeCheckout } from "@/lib/payment-actions";
import { currency, date, label } from "@/lib/format";
import { remainingBalance } from "@/lib/payment-utils";
import { prisma } from "@/lib/prisma";

export default async function TenantPaymentPage({
  params,
  searchParams
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  const payment = await prisma.payment.findUnique({ where: { paymentToken: token }, include: { tenant: true, property: true, lease: true } });
  if (!payment) notFound();

  const history = await prisma.payment.findMany({
    where: { tenantId: payment.tenantId, leaseId: payment.leaseId },
    orderBy: { dueDate: "desc" }
  });
  const balance = remainingBalance(payment.amountDue, payment.amountPaid);
  const canPay = ["due", "late", "partial", "failed"].includes(payment.status) && balance > 0;
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  const canMock = process.env.NODE_ENV !== "production" && !stripeConfigured;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div><h1 className="text-2xl font-semibold text-slate-950">Rent Payment</h1><p className="mt-1 text-sm text-slate-600">Secure payment link for {payment.tenant.firstName} {payment.tenant.lastName}.</p></div>
      {query.error ? <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error}</div> : null}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <dl className="grid gap-4 md:grid-cols-3">
          <div><dt className="text-xs font-medium uppercase text-slate-500">Tenant</dt><dd>{payment.tenant.firstName} {payment.tenant.lastName}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Property</dt><dd>{payment.property.address}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Lease</dt><dd>{date(payment.lease.leaseStartDate)} to {date(payment.lease.leaseEndDate)}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Amount due</dt><dd>{currency(payment.amountDue)}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Amount paid</dt><dd>{currency(payment.amountPaid)}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Remaining</dt><dd>{currency(balance)}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Due date</dt><dd>{date(payment.dueDate)}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Status</dt><dd>{label(payment.status)}</dd></div>
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          {canPay && stripeConfigured ? (
            <form action={startStripeCheckout.bind(null, token)}><button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">Pay now with Stripe</button></form>
          ) : null}
          {canPay && canMock ? (
            <form action={completeMockPayment.bind(null, token)}>
              <button className="rounded-md bg-amber-600 px-4 py-2 text-sm font-medium text-white" type="submit">Mock payment — development only</button>
            </form>
          ) : null}
          {payment.status === "paid" ? <Link className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href={`/pay/${token}/receipt`}>View receipt</Link> : null}
        </div>
        {canMock ? <p className="mt-3 text-sm text-amber-700">Development-only mock payment is shown because Stripe is not configured. It is disabled in production.</p> : null}
      </section>
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-950">Payment History</h2>
        <div className="mt-3 grid gap-3">
          {history.map((item) => (
            <div className="rounded-md border border-slate-200 p-3 text-sm" key={item.id}>
              <div className="font-medium">{date(item.dueDate)} - {label(item.status)}</div>
              <div className="text-slate-600">Due {currency(item.amountDue)} · Paid {currency(item.amountPaid)} · Balance {currency(remainingBalance(item.amountDue, item.amountPaid))}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
