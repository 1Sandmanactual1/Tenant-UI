import Link from "next/link";
import { label } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function ApplyPage() {
  const properties = await prisma.property.findMany({
    where: { status: "vacant" },
    orderBy: [{ city: "asc" }, { address: "asc" }]
  });

  return (
    <div className="space-y-6">
      <Link className="inline-flex rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800" href="/login">
        Back to sign in
      </Link>
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Available Rentals</h1>
        <p className="mt-1 text-sm text-slate-600">Browse vacant properties and submit a renter application.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {properties.map((property) => (
          <section className="overflow-hidden rounded-md border border-slate-200 bg-white" key={property.id}>
            <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 text-sm text-slate-500">Property photos coming soon</div>
            <div className="space-y-4 p-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">
                  {property.address}{property.unitNumber ? `, Unit ${property.unitNumber}` : ""}
                </h2>
                <p className="text-sm text-slate-600">{property.city}, {property.state} {property.zipCode}</p>
              </div>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-xs font-medium uppercase text-slate-500">Type</dt><dd>{property.propertyType}</dd></div>
                <div><dt className="text-xs font-medium uppercase text-slate-500">Status</dt><dd>{label(property.status)}</dd></div>
                <div><dt className="text-xs font-medium uppercase text-slate-500">Rent</dt><dd>Contact office</dd></div>
              </dl>
              {property.notes ? <p className="line-clamp-3 text-sm text-slate-700">{property.notes}</p> : null}
              <Link className="inline-flex rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href={`/apply/properties/${property.id}`}>
                View details / Apply
              </Link>
            </div>
          </section>
        ))}
      </div>
      {properties.length === 0 ? (
        <div className="rounded-md border border-slate-200 bg-white p-6 text-sm text-slate-600">No vacant properties are listed right now.</div>
      ) : null}
    </div>
  );
}
