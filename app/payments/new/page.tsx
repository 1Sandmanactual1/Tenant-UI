import { PaymentForm } from "@/app/payments/_form";
import { createPayment } from "@/lib/payment-actions";
import { prisma } from "@/lib/prisma";

export default async function NewPaymentPage() {
  const leases = await prisma.lease.findMany({ include: { tenant: true, property: true }, orderBy: { leaseEndDate: "desc" } });
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-semibold text-slate-950">Create Payment</h1><p className="mt-1 text-sm text-slate-600">Create a rent payment due and secure tenant payment link.</p></div>
      <PaymentForm action={createPayment} leases={leases} />
    </div>
  );
}
