import { Lease, Payment, Property, Tenant } from "@prisma/client";
import { label } from "@/lib/format";

const paymentStatuses = ["due", "paid", "partial", "late", "failed"] as const;

type PaymentFormProps = {
  action: (formData: FormData) => Promise<void>;
  leases: (Lease & { tenant: Tenant; property: Property })[];
  payment?: Payment;
};

function inputDate(value?: Date | null) {
  return value?.toISOString().slice(0, 10);
}

export function PaymentForm({ action, leases, payment }: PaymentFormProps) {
  return (
    <form action={action} className="grid gap-5 rounded-md border border-slate-200 bg-white p-5 md:grid-cols-2">
      <div className="md:col-span-2">
        <label htmlFor="leaseId">Lease</label>
        <select id="leaseId" name="leaseId" required defaultValue={payment?.leaseId ?? ""}>
          <option value="" disabled>Select lease</option>
          {leases.map((lease) => (
            <option key={lease.id} value={lease.id}>
              {lease.tenant.firstName} {lease.tenant.lastName} - {lease.property.address}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="amountDue">Amount due</label>
        <input id="amountDue" name="amountDue" required inputMode="decimal" defaultValue={payment ? Number(payment.amountDue) : ""} />
      </div>
      <div>
        <label htmlFor="amountPaid">Amount paid</label>
        <input id="amountPaid" name="amountPaid" inputMode="decimal" defaultValue={payment ? Number(payment.amountPaid) : "0"} />
      </div>
      <div>
        <label htmlFor="dueDate">Due date</label>
        <input id="dueDate" name="dueDate" type="date" required defaultValue={inputDate(payment?.dueDate)} />
      </div>
      <div>
        <label htmlFor="paidDate">Paid date</label>
        <input id="paidDate" name="paidDate" type="date" defaultValue={inputDate(payment?.paidDate)} />
      </div>
      <div>
        <label htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={payment?.status ?? "due"}>
          {paymentStatuses.map((status) => <option key={status} value={status}>{label(status)}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="paymentMethod">Payment method</label>
        <input id="paymentMethod" name="paymentMethod" defaultValue={payment?.paymentMethod ?? ""} />
      </div>
      <div>
        <label htmlFor="transactionId">Transaction ID</label>
        <input id="transactionId" name="transactionId" defaultValue={payment?.transactionId ?? ""} />
      </div>
      <div>
        <label htmlFor="receiptNumber">Receipt number</label>
        <input id="receiptNumber" name="receiptNumber" defaultValue={payment?.receiptNumber ?? ""} />
      </div>
      <div className="md:col-span-2">
        <label htmlFor="notes">Notes</label>
        <textarea id="notes" name="notes" defaultValue={payment?.notes ?? ""} />
      </div>
      <div className="md:col-span-2">
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">Save payment</button>
      </div>
    </form>
  );
}
