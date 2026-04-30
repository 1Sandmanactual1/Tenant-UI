import { LeaseForm } from "@/app/leases/_form";
import { createLease } from "@/lib/actions";
import { prisma } from "@/lib/prisma";

export default async function NewLeasePage() {
  const [properties, tenants] = await Promise.all([
    prisma.property.findMany({ orderBy: { address: "asc" } }),
    prisma.tenant.findMany({ orderBy: [{ lastName: "asc" }, { firstName: "asc" }] })
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Create Lease</h1>
        <p className="mt-1 text-sm text-slate-600">Add a lease record for a tenant and property.</p>
      </div>
      <LeaseForm action={createLease} properties={properties} tenants={tenants} />
    </div>
  );
}
