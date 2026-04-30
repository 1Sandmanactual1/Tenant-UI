import Link from "next/link";
import { notFound } from "next/navigation";
import { completeStripeSession } from "@/lib/payment-stripe";

export default async function PaymentSuccessPage({
  params,
  searchParams
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ session_id?: string }>;
}) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  if (!query.session_id) notFound();
  const payment = await completeStripeSession(token, query.session_id);
  if (!payment) notFound();
  return (
    <div className="mx-auto max-w-2xl rounded-md border border-slate-200 bg-white p-6">
      <h1 className="text-2xl font-semibold text-slate-950">Payment Complete</h1>
      <p className="mt-3 text-sm text-slate-700">Your payment was confirmed. A receipt is available.</p>
      <Link className="mt-5 inline-block rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href={`/pay/${token}/receipt`}>View receipt</Link>
    </div>
  );
}
