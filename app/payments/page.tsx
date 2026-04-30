import Link from "next/link";
import { CopyLinkButton } from "@/app/leases/_copy-link-button";
import { currency, date, label } from "@/lib/format";
import { getPaymentUrl } from "@/lib/app-url";
import { remainingBalance } from "@/lib/payment-utils";
import { prisma } from "@/lib/prisma";

export default async function PaymentsPage() {
  const payments = await prisma.payment.findMany({
    include: { tenant: true, property: true, lease: true },
    orderBy: { dueDate: "desc" }
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Payments</h1>
          <p className="mt-1 text-sm text-slate-600">Track rent charges, secure payment links, and receipts.</p>
        </div>
        <Link className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href="/payments/new">Create payment</Link>
      </div>
      <div className="grid gap-4">
        {payments.map((payment) => {
          const link = payment.paymentToken ? getPaymentUrl(payment.paymentToken) : "";
          return (
            <section className="rounded-md border border-slate-200 bg-white p-4" key={payment.id}>
              <div className="grid gap-4 lg:grid-cols-[1fr_24rem]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-slate-950">{payment.tenant.firstName} {payment.tenant.lastName}</h2>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{label(payment.status)}</span>
                  </div>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
                    <div><dt className="text-xs font-medium uppercase text-slate-500">Property</dt><dd>{payment.property.address}</dd></div>
                    <div><dt className="text-xs font-medium uppercase text-slate-500">Due</dt><dd>{currency(payment.amountDue)}</dd></div>
                    <div><dt className="text-xs font-medium uppercase text-slate-500">Paid</dt><dd>{currency(payment.amountPaid)}</dd></div>
                    <div><dt className="text-xs font-medium uppercase text-slate-500">Balance</dt><dd>{currency(remainingBalance(payment.amountDue, payment.amountPaid))}</dd></div>
                    <div><dt className="text-xs font-medium uppercase text-slate-500">Due date</dt><dd>{date(payment.dueDate)}</dd></div>
                    <div><dt className="text-xs font-medium uppercase text-slate-500">Receipt</dt><dd>{payment.receiptNumber ?? "None"}</dd></div>
                  </dl>
                </div>
                <div className="min-w-0 space-y-3">
                  {link ? <div className="flex gap-2"><input className="min-w-0 flex-1 truncate" readOnly value={link} /><CopyLinkButton value={link} /></div> : <div className="text-sm text-slate-500">No public link</div>}
                  <div className="flex flex-wrap gap-2">
                    <Link className="rounded-md bg-slate-950 px-3 py-2 text-sm font-medium text-white" href={`/payments/${payment.id}`}>View</Link>
                    <Link className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-950" href={`/payments/${payment.id}/edit`}>Edit</Link>
                    {payment.paymentToken ? <Link className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-950" href={`/pay/${payment.paymentToken}`}>Open tenant page</Link> : null}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
