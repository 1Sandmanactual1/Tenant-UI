import { PropertyForm } from "@/app/properties/_form";
import { createProperty } from "@/lib/actions";

export default function NewPropertyPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Create Property</h1>
        <p className="mt-1 text-sm text-slate-600">Add a rental property or unit.</p>
      </div>
      <PropertyForm action={createProperty} />
    </div>
  );
}
