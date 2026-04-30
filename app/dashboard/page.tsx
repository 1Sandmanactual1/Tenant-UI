import Link from "next/link";
import { expiredLeaseWhere, leaseExpiringWithinDaysWhere, renewalResponsesWaitingWhere } from "@/lib/lease-expiration";
import { prisma } from "@/lib/prisma";

async function getDashboardMetrics() {
  const [
    totalProperties,
    occupiedProperties,
    vacantProperties,
    activeTenants,
    activeLeases,
    expiring90,
    expiringLeases,
    expiring30,
    expiredLeases,
    renewalResponsesWaiting,
    duePayments,
    partialPayments,
    openMaintenanceTickets,
    latePayments
  ] = await Promise.all([
    prisma.property.count(),
    prisma.property.count({ where: { status: "occupied" } }),
    prisma.property.count({ where: { status: "vacant" } }),
    prisma.tenant.count({ where: { status: "active" } }),
    prisma.lease.count({ where: { status: "active" } }),
    prisma.lease.count({ where: leaseExpiringWithinDaysWhere(90) }),
    prisma.lease.count({
      where: leaseExpiringWithinDaysWhere(60)
    }),
    prisma.lease.count({ where: leaseExpiringWithinDaysWhere(30) }),
    prisma.lease.count({ where: expiredLeaseWhere() }),
    prisma.lease.count({ where: renewalResponsesWaitingWhere() }),
    prisma.payment.count({ where: { status: "due" } }),
    prisma.payment.count({ where: { status: "partial" } }),
    prisma.maintenanceTicket.count({
      where: { status: { in: ["new", "open", "in_progress", "waiting_on_tenant"] } }
    }),
    prisma.payment.count({ where: { status: "late" } })
  ]);

  return {
    totalProperties,
    occupiedProperties,
    vacantProperties,
    activeTenants,
    activeLeases,
    expiring90,
    expiringLeases,
    expiring30,
    expiredLeases,
    renewalResponsesWaiting,
    duePayments,
    partialPayments,
    openMaintenanceTickets,
    latePayments
  };
}

export default async function DashboardPage({
  searchParams
}: {
  searchParams: Promise<{ unauthorized?: string }>;
}) {
  const [metrics, query] = await Promise.all([getDashboardMetrics(), searchParams]);
  const cards = [
    ["Total properties", metrics.totalProperties],
    ["Occupied properties", metrics.occupiedProperties],
    ["Vacant properties", metrics.vacantProperties],
    ["Active tenants", metrics.activeTenants],
    ["Active leases", metrics.activeLeases],
    ["Leases expiring in 90 days", metrics.expiring90],
    ["Leases expiring in 60 days", metrics.expiringLeases],
    ["Leases expiring in 30 days", metrics.expiring30],
    ["Expired leases", metrics.expiredLeases],
    ["Renewal responses waiting", metrics.renewalResponsesWaiting],
    ["Payments due", metrics.duePayments],
    ["Partial payments", metrics.partialPayments],
    ["Open maintenance tickets", metrics.openMaintenanceTickets],
    ["Late payments", metrics.latePayments]
  ] as const;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">Operating snapshot for properties, tenants, leases, tickets, renewal responses, and payment records.</p>
      </div>
      {query.unauthorized === "administrators" ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Only owner users can manage administrators.
        </div>
      ) : null}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <div className="rounded-md border border-slate-200 bg-white p-5" key={label}>
            <div className="text-sm font-medium text-slate-600">{label}</div>
            <div className="mt-3 text-3xl font-semibold text-slate-950">{value}</div>
          </div>
        ))}
      </section>
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-950">Scope Notes</h2>
        <div className="mt-3 grid gap-3 text-sm text-slate-700 md:grid-cols-2">
          <p>Phase 2 adds a public maintenance form that creates tickets and matches tenants by normalized phone number.</p>
          <p>Phase 3 adds lease expiration tracking and tenant renewal decision links.</p>
          <p>Future phase: integrate payment processor checkout, webhooks, receipts, and reconciliation.</p>
          <p>Future phase: add email/text notifications from stored notification records.</p>
        </div>
      </section>
      <div className="flex flex-wrap gap-3">
        <Link className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href="/properties/new">
          Create property
        </Link>
        <Link className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href="/tenants/new">
          Create tenant
        </Link>
        <Link className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href="/leases/new">
          Create lease
        </Link>
        <Link className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href="/leases/expiring">
          View expiring leases
        </Link>
      </div>
    </div>
  );
}
