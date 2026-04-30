import Link from "next/link";
import { label } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function TenantsPage() {
  const tenants = await prisma.tenant.findMany({
    include: { currentProperty: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }]
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Tenants</h1>
          <p className="mt-1 text-sm text-slate-600">Manage tenant contact details and current property assignment.</p>
        </div>
        <Link className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href="/tenants/new">
          Create tenant
        </Link>
      </div>
      <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Normalized</th>
              <th className="px-4 py-3 font-medium">Property</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {tenants.map((tenant) => (
              <tr key={tenant.id}>
                <td className="px-4 py-3 font-medium text-slate-950">{tenant.firstName} {tenant.lastName}</td>
                <td className="px-4 py-3 text-slate-700">{tenant.phoneNumber}</td>
                <td className="px-4 py-3 text-slate-700">{tenant.normalizedPhoneNumber}</td>
                <td className="px-4 py-3 text-slate-700">{tenant.currentProperty?.address ?? "Unassigned"}</td>
                <td className="px-4 py-3 text-slate-700">{label(tenant.status)}</td>
                <td className="px-4 py-3">
                  <Link className="font-medium text-slate-950 underline" href={`/tenants/${tenant.id}/edit`}>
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
