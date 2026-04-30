import Link from "next/link";

export default async function PaymentCancelPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <div className="mx-auto max-w-2xl rounded-md border border-slate-200 bg-white p-6">
      <h1 className="text-2xl font-semibold text-slate-950">Payment Canceled</h1>
      <p className="mt-3 text-sm text-slate-700">No payment was completed. You can return to the payment page and try again.</p>
      <Link className="mt-5 inline-block rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href={`/pay/${token}`}>Return to payment</Link>
    </div>
  );
}
