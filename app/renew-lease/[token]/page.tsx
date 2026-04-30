import { notFound } from "next/navigation";
import { submitTenantRenewalDecision } from "@/lib/actions";
import { currency, date } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function RenewLeasePage({
  params,
  searchParams
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ submitted?: string }>;
}) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  const lease = await prisma.lease.findUnique({
    where: { renewalToken: token },
    include: { tenant: true, property: true }
  });

  if (!lease) {
    notFound();
  }

  if (query.submitted === "1") {
    return (
      <div className="mx-auto max-w-2xl rounded-md border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-semibold text-slate-950">Renewal Decision Submitted</h1>
        <p className="mt-3 text-sm text-slate-700">Thank you. Your response has been recorded and the office will review it.</p>
      </div>
    );
  }

  const action = submitTenantRenewalDecision.bind(null, token);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Lease Renewal Decision</h1>
        <p className="mt-1 text-sm text-slate-600">Review your lease information and let the office know how you would like to proceed.</p>
      </div>
      <section className="grid gap-4 rounded-md border border-slate-200 bg-white p-5 md:grid-cols-2">
        <div>
          <div className="text-xs font-medium uppercase text-slate-500">Tenant</div>
          <div className="mt-1 text-sm text-slate-950">{lease.tenant.firstName} {lease.tenant.lastName}</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase text-slate-500">Property</div>
          <div className="mt-1 text-sm text-slate-950">
            {lease.property.address}
            {lease.property.unitNumber ? `, Unit ${lease.property.unitNumber}` : ""}
          </div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase text-slate-500">Lease end date</div>
          <div className="mt-1 text-sm text-slate-950">{date(lease.leaseEndDate)}</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase text-slate-500">Current monthly rent</div>
          <div className="mt-1 text-sm text-slate-950">{currency(lease.monthlyRentAmount)}</div>
        </div>
      </section>
      <form action={action} className="space-y-5 rounded-md border border-slate-200 bg-white p-5">
        <div>
          <h2 className="text-base font-semibold text-slate-950">Your Decision</h2>
          <p className="mt-1 text-sm text-slate-600">This does not sign a new lease. It records your preference so the office can follow up.</p>
        </div>
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-slate-700">Choose one</legend>
          <label className="flex gap-3 rounded-md border border-slate-200 p-3">
            <input className="mt-1 h-4 w-4" required type="radio" name="renewalStatus" value="tenant_wants_to_renew" />
            <span>
              <span className="block text-sm font-medium text-slate-950">I want to renew my lease</span>
              <span className="block text-sm text-slate-600">The office will follow up with next steps.</span>
            </span>
          </label>
          <label className="flex gap-3 rounded-md border border-slate-200 p-3">
            <input className="mt-1 h-4 w-4" required type="radio" name="renewalStatus" value="tenant_wants_to_end" />
            <span>
              <span className="block text-sm font-medium text-slate-950">I plan to move out/end my lease</span>
              <span className="block text-sm text-slate-600">The office will review move-out timing and next steps.</span>
            </span>
          </label>
          <label className="flex gap-3 rounded-md border border-slate-200 p-3">
            <input className="mt-1 h-4 w-4" required type="radio" name="renewalStatus" value="tenant_requests_changes" />
            <span>
              <span className="block text-sm font-medium text-slate-950">I want to discuss changes before deciding</span>
              <span className="block text-sm text-slate-600">Use the notes box to describe what you would like to discuss.</span>
            </span>
          </label>
        </fieldset>
        <div>
          <label htmlFor="tenantRenewalNotes">Notes</label>
          <textarea id="tenantRenewalNotes" name="tenantRenewalNotes" placeholder="Optional notes for the office." />
        </div>
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">
          Submit decision
        </button>
      </form>
    </div>
  );
}
