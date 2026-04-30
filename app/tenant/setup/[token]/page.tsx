import { notFound } from "next/navigation";
import { completeTenantSetup } from "@/lib/application-actions";
import { prisma } from "@/lib/prisma";

export default async function TenantSetupPage({
  params
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const tenantUser = await prisma.tenantUser.findFirst({
    where: {
      setupToken: token,
      status: "pending_setup",
      setupTokenExpiresAt: { gt: new Date() }
    },
    include: { tenant: { include: { currentProperty: true } } }
  });

  if (!tenantUser) notFound();

  const complete = completeTenantSetup.bind(null, token);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Set Up Tenant Account</h1>
        <p className="mt-1 text-sm text-slate-600">Create a password to activate your tenant portal access.</p>
      </div>
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <dl className="grid gap-3 text-sm">
          <div><dt className="text-xs font-medium uppercase text-slate-500">Tenant</dt><dd>{tenantUser.tenant.firstName} {tenantUser.tenant.lastName}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Email</dt><dd>{tenantUser.email}</dd></div>
          <div><dt className="text-xs font-medium uppercase text-slate-500">Property</dt><dd>{tenantUser.tenant.currentProperty?.address ?? "Assigned property pending"}</dd></div>
        </dl>
      </section>
      <form action={complete} className="space-y-4 rounded-md border border-slate-200 bg-white p-5">
        <label className="block text-sm font-medium text-slate-700">
          Password
          <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" minLength={8} name="password" required type="password" />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Confirm password
          <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" minLength={8} name="confirmPassword" required type="password" />
        </label>
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">Activate account</button>
      </form>
    </div>
  );
}
