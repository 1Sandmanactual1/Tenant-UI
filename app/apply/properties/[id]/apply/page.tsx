import Link from "next/link";
import { notFound } from "next/navigation";
import { submitRentalApplication } from "@/lib/application-actions";
import { prisma } from "@/lib/prisma";

export default async function RentalApplicationPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const property = await prisma.property.findFirst({ where: { id, status: "vacant" } });

  if (!property) notFound();

  const submit = submitRentalApplication.bind(null, property.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link className="text-sm font-medium text-slate-700 underline" href={`/apply/properties/${property.id}`}>Back to property</Link>
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Apply for {property.address}</h1>
        <p className="mt-1 text-sm text-slate-600">This application does not collect SSNs, bank information, credit checks, background checks, or uploads.</p>
      </div>
      <form action={submit} className="grid gap-4 rounded-md border border-slate-200 bg-white p-5 md:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">First name<input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" name="firstName" required /></label>
        <label className="block text-sm font-medium text-slate-700">Last name<input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" name="lastName" required /></label>
        <label className="block text-sm font-medium text-slate-700">Email<input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" name="email" required type="email" /></label>
        <label className="block text-sm font-medium text-slate-700">Phone<input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" name="phone" required /></label>
        <label className="block text-sm font-medium text-slate-700">Desired move-in date<input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" name="desiredMoveInDate" required type="date" /></label>
        <label className="block text-sm font-medium text-slate-700">Monthly income, optional<input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" min="0" name="monthlyIncome" step="0.01" type="number" /></label>
        <label className="block text-sm font-medium text-slate-700 md:col-span-2">Current address, optional<input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" name="currentAddress" /></label>
        <label className="block text-sm font-medium text-slate-700 md:col-span-2">Employer, optional<input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" name="employer" /></label>
        <label className="block text-sm font-medium text-slate-700 md:col-span-2">Notes/message<textarea className="mt-1 min-h-28 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" name="notes" /></label>
        <div className="md:col-span-2">
          <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">Submit application</button>
        </div>
      </form>
    </div>
  );
}
