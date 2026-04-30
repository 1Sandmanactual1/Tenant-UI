import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { label } from "@/lib/format";

export default async function PropertiesPage() {
  const properties = await prisma.property.findMany({ orderBy: [{ city: "asc" }, { address: "asc" }] });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Properties</h1>
          <p className="mt-1 text-sm text-slate-600">Manage rental inventory and occupancy status.</p>
        </div>
        <Link className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href="/properties/new">
          Create property
        </Link>
      </div>
      <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Address</th>
              <th className="px-4 py-3 font-medium">City</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {properties.map((property) => (
              <tr key={property.id}>
                <td className="px-4 py-3 font-medium text-slate-950">
                  {property.address}
                  {property.unitNumber ? `, Unit ${property.unitNumber}` : ""}
                </td>
                <td className="px-4 py-3 text-slate-700">{property.city}, {property.state}</td>
                <td className="px-4 py-3 text-slate-700">{property.propertyType}</td>
                <td className="px-4 py-3 text-slate-700">{label(property.status)}</td>
                <td className="px-4 py-3">
                  <Link className="font-medium text-slate-950 underline" href={`/properties/${property.id}/edit`}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
