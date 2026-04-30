import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { currency, date, label } from "@/lib/format";
import { remainingBalance } from "@/lib/payment-utils";
import { prisma } from "@/lib/prisma";

export default async function TenantDashboardPage() {
  const session = await getServerSession(authOptions);
  if ((session?.user?.accountType !== "tenant" && session?.user?.role !== "tenant") || !session.user.tenantId) redirect("/login?tenant=1");

  const tenant = await prisma.tenant.findUnique({
    where: { id: session.user.tenantId },
    include: {
      currentProperty: true,
      leases: { orderBy: { leaseEndDate: "desc" } },
      payments: { orderBy: { dueDate: "desc" } },
      maintenanceTickets: { orderBy: { createdAt: "desc" } }
    }
  });

  if (!tenant) redirect("/login?tenant=1");

  const activeLease = tenant.leases.find((lease) => lease.status === "active" || lease.status === "expiring_soon") ?? tenant.leases[0];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Tenant Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">Your property, lease, payments, receipts, and maintenance history.</p>
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-950">Profile</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div><dt className="text-xs font-medium uppercase text-slate-500">Name</dt><dd>{tenant.firstName} {tenant.lastName}</dd></div>
            <div><dt className="text-xs font-medium uppercase text-slate-500">Email</dt><dd>{tenant.email}</dd></div>
            <div><dt className="text-xs font-medium uppercase text-slate-500">Phone</dt><dd>{tenant.phoneNumber}</dd></div>
          </dl>
        </div>
        <div className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-950">Property</h2>
          {tenant.currentProperty ? (
            <dl className="mt-4 space-y-3 text-sm">
              <div><dt className="text-xs font-medium uppercase text-slate-500">Address</dt><dd>{tenant.currentProperty.address}{tenant.currentProperty.unitNumber ? `, Unit ${tenant.currentProperty.unitNumber}` : ""}</dd></div>
              <div><dt className="text-xs font-medium uppercase text-slate-500">City/state</dt><dd>{tenant.currentProperty.city}, {tenant.currentProperty.state}</dd></div>
            </dl>
          ) : <p className="mt-4 text-sm text-slate-600">No current property assigned.</p>}
        </div>
      </section>

      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-950">Lease Summary</h2>
        {activeLease ? (
          <dl className="mt-4 grid gap-3 text-sm md:grid-cols-4">
            <div><dt className="text-xs font-medium uppercase text-slate-500">Start</dt><dd>{date(activeLease.leaseStartDate)}</dd></div>
            <div><dt className="text-xs font-medium uppercase text-slate-500">End</dt><dd>{date(activeLease.leaseEndDate)}</dd></div>
            <div><dt className="text-xs font-medium uppercase text-slate-500">Rent</dt><dd>{currency(activeLease.monthlyRentAmount)}</dd></div>
            <div><dt className="text-xs font-medium uppercase text-slate-500">Renewal</dt><dd>{label(activeLease.renewalStatus)}</dd></div>
          </dl>
        ) : <p className="mt-4 text-sm text-slate-600">No lease is currently visible.</p>}
      </section>

      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-950">Payments</h2>
        <div className="mt-4 grid gap-3">
          {tenant.payments.map((payment) => (
            <div className="rounded-md border border-slate-200 p-4" key={payment.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-950">{date(payment.dueDate)} · {label(payment.status)}</p>
                  <p className="text-sm text-slate-600">Due {currency(payment.amountDue)} · Paid {currency(payment.amountPaid)} · Balance {currency(remainingBalance(payment.amountDue, payment.amountPaid))}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {payment.paymentToken ? <Link className="rounded-md bg-slate-950 px-3 py-2 text-sm font-medium text-white" href={`/pay/${payment.paymentToken}`}>Open payment</Link> : null}
                  {payment.paymentToken && payment.receiptNumber ? <Link className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-950" href={`/pay/${payment.paymentToken}/receipt`}>Receipt</Link> : null}
                </div>
              </div>
            </div>
          ))}
          {tenant.payments.length === 0 ? <p className="text-sm text-slate-600">No payments found.</p> : null}
        </div>
      </section>

      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-950">Maintenance Tickets</h2>
        <div className="mt-4 grid gap-3">
          {tenant.maintenanceTickets.map((ticket) => (
            <div className="rounded-md border border-slate-200 p-4" key={ticket.id}>
              <p className="font-medium text-slate-950">{ticket.ticketNumber ?? ticket.id.slice(0, 8)} · {ticket.issueCategory}</p>
              <p className="text-sm text-slate-600">{label(ticket.status)} · {label(ticket.urgency)} · {date(ticket.createdAt)}</p>
            </div>
          ))}
          {tenant.maintenanceTickets.length === 0 ? <p className="text-sm text-slate-600">No maintenance tickets found.</p> : null}
        </div>
      </section>
    </div>
  );
}
