import { notFound } from "next/navigation";
import { TenantForm } from "@/app/tenants/_form";
import { updateTenant } from "@/lib/actions";
import { prisma } from "@/lib/prisma";

export default async function EditTenantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [tenant, properties] = await Promise.all([
    prisma.tenant.findUnique({ where: { id } }),
    prisma.property.findMany({ orderBy: { address: "asc" } })
  ]);

  if (!tenant) {
    notFound();
  }

  const action = updateTenant.bind(null, tenant.id);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Edit Tenant</h1>
        <p className="mt-1 text-sm text-slate-600">{tenant.firstName} {tenant.lastName}</p>
      </div>
      <TenantForm action={action} properties={properties} tenant={tenant} />
    </div>
  );
}
