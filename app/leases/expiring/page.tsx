import Link from "next/link";
import { CopyLinkButton } from "@/app/leases/_copy-link-button";
import { generateRenewalLink, sendRenewalLink } from "@/lib/actions";
import { getRenewalUrl } from "@/lib/app-url";
import { currency, date, label } from "@/lib/format";
import { daysUntilExpiration, expiredLeaseWhere, leaseExpiringWithinDaysWhere } from "@/lib/lease-expiration";
import { prisma } from "@/lib/prisma";

type ExpiringLeasesSearchParams = {
  email?: string;
  emailDetail?: string;
  sms?: string;
  smsDetail?: string;
  renewalUrl?: string;
  lastSent?: string;
};

function resultClass(status?: string) {
  if (status === "sent") {
    return "border-emerald-200 bg-emerald-50 text-emerald-900";
  }

  if (status === "failed") {
    return "border-red-200 bg-red-50 text-red-900";
  }

  return "border-amber-200 bg-amber-50 text-amber-950";
}

export default async function ExpiringLeasesPage({
  searchParams
}: {
  searchParams: Promise<ExpiringLeasesSearchParams>;
}) {
  const [leases, params] = await Promise.all([
    prisma.lease.findMany({
      where: {
        OR: [leaseExpiringWithinDaysWhere(90), expiredLeaseWhere()]
      },
      include: { tenant: true, property: true },
      orderBy: { leaseEndDate: "asc" }
    }),
    searchParams
  ]);
  const hasSendResult = Boolean(params.email || params.sms);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Expiring Leases</h1>
        <p className="mt-1 text-sm text-slate-600">Track leases expiring within 90 days, expired leases, and renewal decisions.</p>
      </div>

      {hasSendResult ? (
        <section className="space-y-2 rounded-md border border-slate-200 bg-white p-4 text-sm">
          <h2 className="font-semibold text-slate-950">Send link result</h2>
          <div className={`rounded-md border p-3 ${resultClass(params.email)}`}>{params.emailDetail}</div>
          <div className={`rounded-md border p-3 ${resultClass(params.sms)}`}>{params.smsDetail}</div>
          {params.lastSent ? <div className="text-slate-700">Last sent updated: {date(new Date(params.lastSent))}</div> : null}
          {params.renewalUrl ? (
            <div className="flex max-w-3xl gap-2">
              <input className="min-w-0 flex-1" readOnly value={params.renewalUrl} />
              <CopyLinkButton value={params.renewalUrl} />
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="grid gap-4">
        {leases.map((lease) => {
          const days = daysUntilExpiration(lease.leaseEndDate);
          const renewalLink = lease.renewalToken ? getRenewalUrl(lease.renewalToken) : "";
          const lastSent = lease.renewalOfferSentAt ? date(lease.renewalOfferSentAt) : "Never";

          return (
            <section className="rounded-md border border-slate-200 bg-white p-4" key={lease.id}>
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,28rem)]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-950">{lease.tenant.firstName} {lease.tenant.lastName}</h2>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{label(lease.renewalStatus)}</span>
                  </div>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
                    <div>
                      <dt className="text-xs font-medium uppercase text-slate-500">Property</dt>
                      <dd className="mt-1 text-slate-950">{lease.property.address}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase text-slate-500">Term</dt>
                      <dd className="mt-1 text-slate-950">{date(lease.leaseStartDate)} to {date(lease.leaseEndDate)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase text-slate-500">Days</dt>
                      <dd className="mt-1 text-slate-950">{days < 0 ? `${Math.abs(days)} overdue` : days}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase text-slate-500">Rent</dt>
                      <dd className="mt-1 text-slate-950">{currency(lease.monthlyRentAmount)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase text-slate-500">Lease status</dt>
                      <dd className="mt-1 text-slate-950">{label(lease.status)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase text-slate-500">Last sent</dt>
                      <dd className="mt-1 text-slate-950">{lastSent}</dd>
                    </div>
                  </dl>
                </div>

                <div className="min-w-0 space-y-3">
                  <div>
                    <div className="text-xs font-medium uppercase text-slate-500">Renewal link</div>
                    {renewalLink ? (
                      <div className="mt-1 flex gap-2">
                        <input className="min-w-0 flex-1 truncate" readOnly title={renewalLink} value={renewalLink} />
                        <CopyLinkButton value={renewalLink} />
                      </div>
                    ) : (
                      <div className="mt-1 text-sm text-slate-500">No link generated yet</div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!renewalLink ? (
                      <form action={generateRenewalLink.bind(null, lease.id)}>
                        <button className="rounded-md bg-slate-950 px-3 py-2 text-sm font-medium text-white" type="submit">
                          Generate link
                        </button>
                      </form>
                    ) : null}
                    {renewalLink ? (
                      <form action={sendRenewalLink.bind(null, lease.id)}>
                        <input name="returnTo" type="hidden" value="/leases/expiring" />
                        <button className="rounded-md bg-slate-950 px-3 py-2 text-sm font-medium text-white" type="submit">
                          Send link
                        </button>
                      </form>
                    ) : null}
                    <Link className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-950" href={`/leases/${lease.id}/edit`}>
                      Edit
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
