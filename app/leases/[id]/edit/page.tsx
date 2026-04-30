import { notFound } from "next/navigation";
import { CopyLinkButton } from "@/app/leases/_copy-link-button";
import { LeaseForm } from "@/app/leases/_form";
import {
  generateRenewalLink,
  regenerateRenewalToken,
  sendRenewalLink,
  updateLease,
  updateLeaseRenewal,
  updateRenewalSlug
} from "@/lib/actions";
import { getRenewalUrl } from "@/lib/app-url";
import { date, label } from "@/lib/format";
import { renewalStatuses } from "@/lib/options";
import { prisma } from "@/lib/prisma";

export default async function EditLeasePage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    renewalError?: string;
    renewalSaved?: string;
    email?: string;
    emailDetail?: string;
    sms?: string;
    smsDetail?: string;
    lastSent?: string;
  }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [lease, properties, tenants] = await Promise.all([
    prisma.lease.findUnique({ where: { id } }),
    prisma.property.findMany({ orderBy: { address: "asc" } }),
    prisma.tenant.findMany({ orderBy: [{ lastName: "asc" }, { firstName: "asc" }] })
  ]);

  if (!lease) {
    notFound();
  }

  const action = updateLease.bind(null, lease.id);
  const renewalAction = updateLeaseRenewal.bind(null, lease.id);
  const slugAction = updateRenewalSlug.bind(null, lease.id);
  const renewalLink = lease.renewalToken ? getRenewalUrl(lease.renewalToken) : "";
  const canGenerateLink = !lease.renewalToken;
  const hasSendResult = Boolean(query.email || query.sms);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Edit Lease</h1>
        <p className="mt-1 text-sm text-slate-600">Update lease details, renewal status, and tenant response information.</p>
      </div>
      <LeaseForm action={action} lease={lease} properties={properties} tenants={tenants} />
      <section className="space-y-5 rounded-md border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-950">Renewal Workflow</h2>
            <p className="mt-1 text-sm text-slate-600">Generate a tenant renewal link, track responses, and add admin notes.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canGenerateLink ? (
              <form action={generateRenewalLink.bind(null, lease.id)}>
                <button className="rounded-md bg-slate-950 px-3 py-2 text-sm font-medium text-white" type="submit">
                  Generate renewal link
                </button>
              </form>
            ) : null}
            {renewalLink ? (
              <form action={sendRenewalLink.bind(null, lease.id)}>
                <input name="returnTo" type="hidden" value={`/leases/${lease.id}/edit`} />
                <button className="rounded-md bg-slate-950 px-3 py-2 text-sm font-medium text-white" type="submit">
                  Send link
                </button>
              </form>
            ) : null}
          </div>
        </div>

        {query.renewalError ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.renewalError}</div>
        ) : null}
        {query.renewalSaved ? (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">Renewal link updated.</div>
        ) : null}
        {hasSendResult ? (
          <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800">
            <div className="font-medium text-slate-950">Send link result</div>
            <div>Email: {query.emailDetail}</div>
            <div>SMS: {query.smsDetail}</div>
            {query.lastSent ? <div>Last sent updated: {date(new Date(query.lastSent))}</div> : null}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="text-xs font-medium uppercase text-slate-500">Current renewal status</div>
            <div className="mt-1 text-sm text-slate-950">{label(lease.renewalStatus)}</div>
          </div>
          <div>
            <div className="text-xs font-medium uppercase text-slate-500">Offer sent</div>
            <div className="mt-1 text-sm text-slate-950">{lease.renewalOfferSentAt ? date(lease.renewalOfferSentAt) : "Not sent"}</div>
          </div>
          <div>
            <div className="text-xs font-medium uppercase text-slate-500">Tenant response date</div>
            <div className="mt-1 text-sm text-slate-950">{lease.tenantResponseAt ? date(lease.tenantResponseAt) : "No response yet"}</div>
          </div>
          <div>
            <div className="text-xs font-medium uppercase text-slate-500">Renewal link</div>
            {renewalLink ? (
              <div className="mt-1 flex gap-2">
                <input className="min-w-0 flex-1" readOnly value={renewalLink} />
                <CopyLinkButton value={renewalLink} />
              </div>
            ) : (
              <div className="mt-1 text-sm text-slate-500">No link generated</div>
            )}
          </div>
          <div className="md:col-span-2 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            Human-readable links like <span className="font-medium">/renew-lease/Riley</span> are easier to guess. Generated random tokens are safer. A good compromise is a readable slug with a random suffix, such as <span className="font-medium">riley-patel-2026-a7k9</span>.
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-[1fr_auto]">
          <form action={slugAction} className="grid gap-4 md:grid-cols-[1fr_auto]">
            <div>
              <label htmlFor="renewalToken">Editable renewal slug/token</label>
              <input id="renewalToken" name="renewalToken" required defaultValue={lease.renewalToken ?? ""} placeholder="riley-patel-2026-a7k9" />
              <p className="mt-1 text-xs text-slate-500">Allowed: letters, numbers, hyphens, and underscores. No spaces or special characters.</p>
            </div>
            <button className="self-end rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">
              Save slug
            </button>
          </form>
          <form action={regenerateRenewalToken.bind(null, lease.id)} className="self-end">
            <button className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-950" type="submit">
              Regenerate secure token
            </button>
          </form>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <div className="text-xs font-medium uppercase text-slate-500">Tenant notes</div>
            <div className="mt-1 whitespace-pre-wrap rounded-md bg-slate-50 p-3 text-sm text-slate-950">
              {lease.tenantRenewalNotes || "No tenant notes submitted."}
            </div>
          </div>
        </div>

        <form action={renewalAction} className="grid gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="renewalStatus">Renewal status</label>
            <select id="renewalStatus" name="renewalStatus" defaultValue={lease.renewalStatus}>
              {renewalStatuses.map((status) => (
                <option key={status} value={status}>
                  {label(status)}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="adminRenewalNotes">Admin renewal notes</label>
            <textarea id="adminRenewalNotes" name="adminRenewalNotes" defaultValue={lease.adminRenewalNotes ?? ""} />
          </div>
          <div className="md:col-span-2">
            <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">
              Save renewal details
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
