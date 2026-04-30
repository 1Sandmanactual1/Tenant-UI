import { TenantForm } from "@/app/tenants/_form";
import { createTenant } from "@/lib/actions";
import { prisma } from "@/lib/prisma";

export default async function NewTenantPage() {
  const properties = await prisma.property.findMany({ orderBy: { address: "asc" } });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Create Tenant</h1>
        <p className="mt-1 text-sm text-slate-600">Phone numbers are normalized before active-tenant matching.</p>
      </div>
      <TenantForm action={createTenant} properties={properties} />
    </div>
  );
}
