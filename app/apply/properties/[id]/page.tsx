import Link from "next/link";
import { notFound } from "next/navigation";
import { label } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function ApplyPropertyDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const property = await prisma.property.findFirst({ where: { id, status: "vacant" } });

  if (!property) notFound();

  return (
    <div className="space-y-6">
      <Link className="text-sm font-medium text-slate-700 underline" href="/apply">Back to available rentals</Link>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="overflow-hidden rounded-md border border-slate-200 bg-white">
          <div className="flex aspect-video items-center justify-center bg-slate-100 text-sm text-slate-500">Image gallery placeholder</div>
          <div className="p-5">
            <h1 className="text-2xl font-semibold text-slate-950">
              {property.address}{property.unitNumber ? `, Unit ${property.unitNumber}` : ""}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{property.city}, {property.state} {property.zipCode}</p>
            {property.notes ? <p className="mt-4 text-sm text-slate-700">{property.notes}</p> : null}
          </div>
        </section>
        <aside className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-950">Rental Details</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div><dt className="text-xs font-medium uppercase text-slate-500">Property type</dt><dd>{property.propertyType}</dd></div>
            <div><dt className="text-xs font-medium uppercase text-slate-500">Availability</dt><dd>{label(property.status)}</dd></div>
            <div><dt className="text-xs font-medium uppercase text-slate-500">Rent</dt><dd>Contact office</dd></div>
          </dl>
          <Link className="mt-6 inline-flex w-full justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href={`/apply/properties/${property.id}/apply`}>
            Apply for this property
          </Link>
        </aside>
      </div>
    </div>
  );
}
