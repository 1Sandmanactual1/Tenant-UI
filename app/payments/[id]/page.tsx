import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyLinkButton } from "@/app/leases/_copy-link-button";
import { getPaymentUrl } from "@/lib/app-url";
import { currency, date, label } from "@/lib/format";
import { generatePaymentLink } from "@/lib/payment-actions";
import { remainingBalance } from "@/lib/payment-utils";
import { prisma } from "@/lib/prisma";

export default async function PaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payment = await prisma.payment.findUnique({ where: { id }, include: { tenant: true, property: true, lease: true } });
  if (!payment) notFound();
  const paymentLink = payment.paymentToken ? getPaymentUrl(payment.paymentToken) : "";

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div><h1 className="text-2xl font-semibold text-slate-950">Payment Detail</h1><p className="mt-1 text-sm text-slate-600">{payment.tenant.firstName} {payment.tenant.lastName} - {payment.property.address}</p></div>
        <Link className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-950" href={`/payments/${payment.id}/edit`}>Edit</Link>
      </div>
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <dl className="grid gap-4 md:grid-cols-3">
          <div><dt className="text-xs font-medium uppercase text-slate-500">Status</dt><dd>{label(payment.status)}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Amount due</dt><dd>{currency(payment.amountDue)}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Amount paid</dt><dd>{currency(payment.amountPaid)}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Remaining</dt><dd>{currency(remainingBalance(payment.amountDue, payment.amountPaid))}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Due date</dt><dd>{date(payment.dueDate)}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Paid date</dt><dd>{payment.paidDate ? date(payment.paidDate) : "Not paid"}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Method</dt><dd>{payment.paymentMethod ?? "None"}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Transaction</dt><dd className="truncate">{payment.transactionId ?? payment.stripeCheckoutSessionId ?? "None"}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Receipt</dt><dd>{payment.receiptNumber ?? "None"}</dd></div>
        </dl>
        <div className="mt-5">
          <div className="text-xs font-medium uppercase text-slate-500">Tenant payment link</div>
          {paymentLink ? (
            <div className="mt-1 flex max-w-3xl gap-2"><input className="min-w-0 flex-1 truncate" readOnly value={paymentLink} /><CopyLinkButton value={paymentLink} /></div>
          ) : (
            <form action={generatePaymentLink.bind(null, payment.id)} className="mt-2">
              <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">Generate payment link</button>
            </form>
          )}
        </div>
        {payment.notes ? <div className="mt-5"><div className="text-xs font-medium uppercase text-slate-500">Notes</div><div className="mt-1 whitespace-pre-wrap text-sm">{payment.notes}</div></div> : null}
      </section>
    </div>
  );
}
