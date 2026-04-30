import Link from "next/link";
import { currency, date, label } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function LeasesPage() {
  const leases = await prisma.lease.findMany({
    include: { tenant: true, property: true },
    orderBy: { leaseEndDate: "asc" }
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Leases</h1>
          <p className="mt-1 text-sm text-slate-600">Manage lease dates, rent, deposits, and document references.</p>
        </div>
        <Link className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href="/leases/new">
          Create lease
        </Link>
        <Link className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-950" href="/leases/expiring">
          Expiring leases
        </Link>
      </div>
      <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Tenant</th>
              <th className="px-4 py-3 font-medium">Property</th>
              <th className="px-4 py-3 font-medium">Term</th>
              <th className="px-4 py-3 font-medium">Rent</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Renewal</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {leases.map((lease) => (
              <tr key={lease.id}>
                <td className="px-4 py-3 font-medium text-slate-950">{lease.tenant.firstName} {lease.tenant.lastName}</td>
                <td className="px-4 py-3 text-slate-700">{lease.property.address}</td>
                <td className="px-4 py-3 text-slate-700">{date(lease.leaseStartDate)} to {date(lease.leaseEndDate)}</td>
                <td className="px-4 py-3 text-slate-700">{currency(lease.monthlyRentAmount)}</td>
                <td className="px-4 py-3 text-slate-700">{label(lease.status)}</td>
                <td className="px-4 py-3 text-slate-700">{label(lease.renewalStatus)}</td>
                <td className="px-4 py-3">
                  <Link className="font-medium text-slate-950 underline" href={`/leases/${lease.id}/edit`}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
