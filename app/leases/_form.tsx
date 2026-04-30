import { Lease, Property, Tenant } from "@prisma/client";
import { currency, label } from "@/lib/format";
import { leaseStatuses } from "@/lib/options";

type LeaseFormProps = {
  action: (formData: FormData) => Promise<void>;
  lease?: Lease;
  properties: Property[];
  tenants: Tenant[];
};

function inputDate(value?: Date) {
  return value?.toISOString().slice(0, 10);
}

export function LeaseForm({ action, lease, properties, tenants }: LeaseFormProps) {
  return (
    <form action={action} className="grid gap-5 rounded-md border border-slate-200 bg-white p-5 md:grid-cols-2">
      <div>
        <label htmlFor="tenantId">Tenant</label>
        <select id="tenantId" name="tenantId" required defaultValue={lease?.tenantId ?? ""}>
          <option value="" disabled>Select tenant</option>
          {tenants.map((tenant) => (
            <option key={tenant.id} value={tenant.id}>
              {tenant.firstName} {tenant.lastName}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="propertyId">Property</label>
        <select id="propertyId" name="propertyId" required defaultValue={lease?.propertyId ?? ""}>
          <option value="" disabled>Select property</option>
          {properties.map((property) => (
            <option key={property.id} value={property.id}>
              {property.address}
              {property.unitNumber ? `, Unit ${property.unitNumber}` : ""}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="leaseStartDate">Lease start date</label>
        <input id="leaseStartDate" name="leaseStartDate" type="date" required defaultValue={inputDate(lease?.leaseStartDate)} />
      </div>
      <div>
        <label htmlFor="leaseEndDate">Lease end date</label>
        <input id="leaseEndDate" name="leaseEndDate" type="date" required defaultValue={inputDate(lease?.leaseEndDate)} />
      </div>
      <div>
        <label htmlFor="monthlyRentAmount">Monthly rent amount</label>
        <input id="monthlyRentAmount" name="monthlyRentAmount" required inputMode="decimal" defaultValue={lease ? Number(lease.monthlyRentAmount) : ""} placeholder={currency(1500)} />
      </div>
      <div>
        <label htmlFor="depositAmount">Deposit amount</label>
        <input id="depositAmount" name="depositAmount" required inputMode="decimal" defaultValue={lease ? Number(lease.depositAmount) : ""} placeholder={currency(1500)} />
      </div>
      <div>
        <label htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={lease?.status ?? "active"}>
          {leaseStatuses.map((status) => (
            <option key={status} value={status}>
              {label(status)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="signedLeaseDocumentUrl">Signed lease document URL</label>
        <input id="signedLeaseDocumentUrl" name="signedLeaseDocumentUrl" defaultValue={lease?.signedLeaseDocumentUrl ?? ""} />
      </div>
      <div className="md:col-span-2">
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">
          Save lease
        </button>
      </div>
    </form>
  );
}
