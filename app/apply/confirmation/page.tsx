import Link from "next/link";

export default async function ApplicationConfirmationPage({
  searchParams
}: {
  searchParams: Promise<{ application?: string }>;
}) {
  const query = await searchParams;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link className="inline-flex rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800" href="/login">
        Back to sign in
      </Link>
      <section className="rounded-md border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-semibold text-slate-950">Application Submitted</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your renter application was submitted. The office will review it and follow up.
        </p>
        {query.application ? <p className="mt-4 text-sm text-slate-700">Reference: {query.application}</p> : null}
        <Link className="mt-6 inline-flex rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href="/apply">
          Back to available rentals
        </Link>
      </section>
    </div>
  );
}
