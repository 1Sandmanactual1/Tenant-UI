import Link from "next/link";
import { notFound } from "next/navigation";
import { approveApplication, updateApplicationStatus } from "@/lib/application-actions";
import { date, label, currency } from "@/lib/format";
import { prisma } from "@/lib/prisma";

function setupSendMessage(channel: "email" | "sms", status?: string, detail?: string) {
  if (channel === "email" && status === "failed_config_missing") {
    return "Email was not sent because Resend is not configured. Copy the setup link manually or add RESEND_API_KEY and FROM_EMAIL to environment variables.";
  }

  if (channel === "sms" && status === "failed_config_missing") {
    return "SMS was not sent because Twilio is not configured. Copy the setup link manually or add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER to environment variables.";
  }

  if (status === "sent") {
    return channel === "email" ? "Email was sent successfully." : "SMS was sent successfully.";
  }

  if (status === "skipped") {
    return detail ?? (channel === "email" ? "Email was skipped." : "SMS was skipped.");
  }

  if (status === "failed") {
    return detail ?? (channel === "email" ? "Email failed to send." : "SMS failed to send.");
  }

  return detail ?? (channel === "email" ? "Email was not attempted." : "SMS was not attempted.");
}

export default async function ApplicationDetailPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ setupUrl?: string; email?: string; emailDetail?: string; sms?: string; smsDetail?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const application = await prisma.rentalApplication.findUnique({
    where: { id },
    include: { property: true, createdTenant: true }
  });

  if (!application) notFound();

  const setReviewing = updateApplicationStatus.bind(null, application.id);
  const approve = approveApplication.bind(null, application.id);

  return (
    <div className="space-y-6">
      <Link className="text-sm font-medium text-slate-700 underline" href="/applications">Back to applications</Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">{application.firstName} {application.lastName}</h1>
          <p className="mt-1 text-sm text-slate-600">Application for {application.property.address}</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">{label(application.status)}</span>
      </div>

      {query.setupUrl ? (
        <section className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <h2 className="font-semibold">Tenant setup link</h2>
          <p className="mt-1">If email/SMS providers are missing or failed, copy this setup link manually.</p>
          <input className="mt-3 w-full rounded-md border border-amber-300 bg-white px-3 py-2 text-sm" readOnly value={query.setupUrl} />
          <div className="mt-3 space-y-1">
            <p><span className="font-medium">Email:</span> {setupSendMessage("email", query.email, query.emailDetail)}</p>
            <p><span className="font-medium">SMS:</span> {setupSendMessage("sms", query.sms, query.smsDetail)}</p>
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-950">Applicant Details</h2>
          <dl className="mt-4 grid gap-4 text-sm md:grid-cols-2">
            <div><dt className="text-xs font-medium uppercase text-slate-500">Email</dt><dd>{application.email}</dd></div>
            <div><dt className="text-xs font-medium uppercase text-slate-500">Phone</dt><dd>{application.phone}</dd></div>
            <div><dt className="text-xs font-medium uppercase text-slate-500">Desired move-in</dt><dd>{date(application.desiredMoveInDate)}</dd></div>
            <div><dt className="text-xs font-medium uppercase text-slate-500">Monthly income</dt><dd>{application.monthlyIncome ? currency(application.monthlyIncome) : "Not provided"}</dd></div>
            <div><dt className="text-xs font-medium uppercase text-slate-500">Employer</dt><dd>{application.employer ?? "Not provided"}</dd></div>
            <div><dt className="text-xs font-medium uppercase text-slate-500">Current address</dt><dd>{application.currentAddress ?? "Not provided"}</dd></div>
            <div className="md:col-span-2"><dt className="text-xs font-medium uppercase text-slate-500">Notes</dt><dd>{application.notes ?? "None"}</dd></div>
          </dl>
        </section>
        <aside className="space-y-4">
          <section className="rounded-md border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-950">Property</h2>
            <p className="mt-3 text-sm font-medium text-slate-950">{application.property.address}{application.property.unitNumber ? `, Unit ${application.property.unitNumber}` : ""}</p>
            <p className="text-sm text-slate-600">{application.property.city}, {application.property.state}</p>
          </section>
          <section className="rounded-md border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-950">Actions</h2>
            <div className="mt-4 space-y-2">
              <form action={setReviewing}>
                <input name="status" type="hidden" value="reviewing" />
                <button className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-medium" type="submit">Mark reviewing</button>
              </form>
              <form action={setReviewing}>
                <input name="status" type="hidden" value="needs_follow_up" />
                <button className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-medium" type="submit">Needs follow-up</button>
              </form>
              <form action={approve}>
                <button className="w-full rounded-md bg-slate-950 px-3 py-2 text-sm font-medium text-white" type="submit" disabled={application.status === "approved"}>
                  Approve and create tenant setup
                </button>
              </form>
              <form action={setReviewing}>
                <input name="status" type="hidden" value="rejected" />
                <button className="w-full rounded-md border border-red-300 px-3 py-2 text-sm font-medium text-red-700" type="submit">Reject</button>
              </form>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
