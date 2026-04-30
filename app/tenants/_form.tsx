import { Property, Tenant } from "@prisma/client";
import { label } from "@/lib/format";
import { tenantStatuses } from "@/lib/options";

type TenantFormProps = {
  action: (formData: FormData) => Promise<void>;
  properties: Property[];
  tenant?: Tenant;
};

export function TenantForm({ action, properties, tenant }: TenantFormProps) {
  return (
    <form action={action} className="grid gap-5 rounded-md border border-slate-200 bg-white p-5 md:grid-cols-2">
      <div>
        <label htmlFor="firstName">First name</label>
        <input id="firstName" name="firstName" required defaultValue={tenant?.firstName} />
      </div>
      <div>
        <label htmlFor="lastName">Last name</label>
        <input id="lastName" name="lastName" required defaultValue={tenant?.lastName} />
      </div>
      <div>
        <label htmlFor="phoneNumber">Phone number</label>
        <input id="phoneNumber" name="phoneNumber" required defaultValue={tenant?.phoneNumber} />
      </div>
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required defaultValue={tenant?.email} />
      </div>
      <div>
        <label htmlFor="emergencyContactName">Emergency contact name</label>
        <input id="emergencyContactName" name="emergencyContactName" defaultValue={tenant?.emergencyContactName ?? ""} />
      </div>
      <div>
        <label htmlFor="emergencyContactPhone">Emergency contact phone</label>
        <input id="emergencyContactPhone" name="emergencyContactPhone" defaultValue={tenant?.emergencyContactPhone ?? ""} />
      </div>
      <div>
        <label htmlFor="currentPropertyId">Current property</label>
        <select id="currentPropertyId" name="currentPropertyId" defaultValue={tenant?.currentPropertyId ?? ""}>
          <option value="">None</option>
          {properties.map((property) => (
            <option key={property.id} value={property.id}>
              {property.address}
              {property.unitNumber ? `, Unit ${property.unitNumber}` : ""}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={tenant?.status ?? "applicant"}>
          {tenantStatuses.map((status) => (
            <option key={status} value={status}>
              {label(status)}
            </option>
          ))}
        </select>
      </div>
      <div className="md:col-span-2">
        <label htmlFor="notes">Notes</label>
        <textarea id="notes" name="notes" defaultValue={tenant?.notes ?? ""} />
      </div>
      <div className="md:col-span-2">
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">
          Save tenant
        </button>
      </div>
    </form>
  );
}
