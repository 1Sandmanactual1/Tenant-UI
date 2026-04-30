import Link from "next/link";
import { date, label } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function ApplicationsPage({
  searchParams
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const query = await searchParams;
  const status = query.status;
  const applications = await prisma.rentalApplication.findMany({
    where: status ? { status: status as never } : undefined,
    include: { property: true, createdTenant: true },
    orderBy: { createdAt: "desc" }
  });

  const statuses = ["submitted", "reviewing", "needs_follow_up", "approved", "rejected"];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Applications</h1>
        <p className="mt-1 text-sm text-slate-600">Review public renter applications and approve tenant account setup.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link className={`rounded-md px-3 py-2 text-sm ${!status ? "bg-slate-950 text-white" : "bg-white text-slate-800 border border-slate-300"}`} href="/applications">All</Link>
        {statuses.map((value) => (
          <Link className={`rounded-md px-3 py-2 text-sm ${status === value ? "bg-slate-950 text-white" : "bg-white text-slate-800 border border-slate-300"}`} href={`/applications?status=${value}`} key={value}>
            {label(value)}
          </Link>
        ))}
      </div>
      <div className="grid gap-4">
        {applications.map((application) => (
          <section className="rounded-md border border-slate-200 bg-white p-4" key={application.id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-slate-950">{application.firstName} {application.lastName}</h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{label(application.status)}</span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{application.email} · {application.phone}</p>
                <p className="mt-2 text-sm text-slate-700">
                  {application.property.address}{application.property.unitNumber ? `, Unit ${application.property.unitNumber}` : ""} · Desired move-in {date(application.desiredMoveInDate)}
                </p>
                {application.createdTenant ? <p className="mt-2 text-sm text-emerald-700">Linked tenant: {application.createdTenant.firstName} {application.createdTenant.lastName}</p> : null}
              </div>
              <div className="text-right">
                <p className="text-xs uppercase text-slate-500">Submitted</p>
                <p className="text-sm text-slate-700">{date(application.createdAt)}</p>
                <Link className="mt-3 inline-flex rounded-md bg-slate-950 px-3 py-2 text-sm font-medium text-white" href={`/applications/${application.id}`}>
                  View
                </Link>
              </div>
            </div>
          </section>
        ))}
      </div>
      {applications.length === 0 ? <div className="rounded-md border border-slate-200 bg-white p-6 text-sm text-slate-600">No applications found.</div> : null}
    </div>
  );
}
