import Link from "next/link";

export default async function MaintenanceRequestConfirmationPage({
  searchParams
}: {
  searchParams: Promise<{ ticket?: string; matched?: string; ignored?: string }>;
}) {
  const params = await searchParams;
  const wasIgnored = params.ignored === "1";
  const wasMatched = params.matched === "1";

  return (
    <div className="mx-auto max-w-2xl rounded-md border border-slate-200 bg-white p-6">
      <h1 className="text-2xl font-semibold text-slate-950">Request Submitted</h1>
      {wasIgnored ? (
        <p className="mt-3 text-sm text-slate-700">Thanks. If follow-up is needed, the office will contact you.</p>
      ) : (
        <div className="mt-3 space-y-3 text-sm text-slate-700">
          <p>Your maintenance request has been submitted.</p>
          {params.ticket ? (
            <p>
              Ticket number: <span className="font-semibold text-slate-950">{params.ticket}</span>
            </p>
          ) : null}
          <p>
            {wasMatched
              ? "We matched this request to an active tenant record using the submitted phone number."
              : "We could not automatically match this phone number. The office may need to verify your information."}
          </p>
        </div>
      )}
      <Link className="mt-6 inline-block rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href="/maintenance-request">
        Submit another request
      </Link>
    </div>
  );
}
