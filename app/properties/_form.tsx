import { Property } from "@prisma/client";
import { propertyStatuses } from "@/lib/options";
import { label } from "@/lib/format";

type PropertyFormProps = {
  action: (formData: FormData) => Promise<void>;
  property?: Property;
};

export function PropertyForm({ action, property }: PropertyFormProps) {
  return (
    <form action={action} className="grid gap-5 rounded-md border border-slate-200 bg-white p-5 md:grid-cols-2">
      <div>
        <label htmlFor="address">Address</label>
        <input id="address" name="address" required defaultValue={property?.address} />
      </div>
      <div>
        <label htmlFor="unitNumber">Unit number</label>
        <input id="unitNumber" name="unitNumber" defaultValue={property?.unitNumber ?? ""} />
      </div>
      <div>
        <label htmlFor="city">City</label>
        <input id="city" name="city" required defaultValue={property?.city} />
      </div>
      <div>
        <label htmlFor="state">State</label>
        <input id="state" name="state" required defaultValue={property?.state} />
      </div>
      <div>
        <label htmlFor="zipCode">Zip code</label>
        <input id="zipCode" name="zipCode" required defaultValue={property?.zipCode} />
      </div>
      <div>
        <label htmlFor="propertyType">Property type</label>
        <input id="propertyType" name="propertyType" required defaultValue={property?.propertyType ?? "Single family"} />
      </div>
      <div>
        <label htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={property?.status ?? "vacant"}>
          {propertyStatuses.map((status) => (
            <option key={status} value={status}>
              {label(status)}
            </option>
          ))}
        </select>
      </div>
      <div className="md:col-span-2">
        <label htmlFor="notes">Notes</label>
        <textarea id="notes" name="notes" defaultValue={property?.notes ?? ""} />
      </div>
      <div className="md:col-span-2">
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">
          Save property
        </button>
      </div>
    </form>
  );
}
