import { notFound } from "next/navigation";
import { PropertyForm } from "@/app/properties/_form";
import { updateProperty } from "@/lib/actions";
import { prisma } from "@/lib/prisma";

export default async function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const property = await prisma.property.findUnique({ where: { id } });

  if (!property) {
    notFound();
  }

  const action = updateProperty.bind(null, property.id);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Edit Property</h1>
        <p className="mt-1 text-sm text-slate-600">{property.address}</p>
      </div>
      <PropertyForm action={action} property={property} />
    </div>
  );
}
