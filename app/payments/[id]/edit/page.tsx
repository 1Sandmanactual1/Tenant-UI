import { notFound } from "next/navigation";
import { PaymentForm } from "@/app/payments/_form";
import { updatePayment } from "@/lib/payment-actions";
import { prisma } from "@/lib/prisma";

export default async function EditPaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [payment, leases] = await Promise.all([
    prisma.payment.findUnique({ where: { id } }),
    prisma.lease.findMany({ include: { tenant: true, property: true }, orderBy: { leaseEndDate: "desc" } })
  ]);
  if (!payment) notFound();
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-semibold text-slate-950">Edit Payment</h1><p className="mt-1 text-sm text-slate-600">Update payment status, manual payment details, and notes.</p></div>
      <PaymentForm action={updatePayment.bind(null, payment.id)} leases={leases} payment={payment} />
    </div>
  );
}
