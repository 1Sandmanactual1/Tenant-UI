import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { LoginForm } from "@/app/login/_login-form";
import { authOptions } from "@/lib/auth-options";

export default async function LoginPage() {
  const session = await getServerSession(authOptions);

  if (session?.user?.accountType === "admin") {
    redirect("/dashboard");
  }

  if (session?.user?.accountType === "tenant" || session?.user?.role === "tenant") {
    redirect("/tenant/dashboard");
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-5xl flex-col justify-center">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-950">Sign In</h1>
        <p className="mt-1 text-sm text-slate-600">Choose the right option for administrators, tenants, or new applicants.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-950">Admin Login</h2>
          <p className="mt-1 text-sm text-slate-600">Owners and staff admins manage properties, tenants, leases, tickets, and payments.</p>
          <div className="mt-5">
            <LoginForm providerId="credentials" redirectTo="/dashboard" submitLabel="Sign in as admin" />
          </div>
        </section>
        <section className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-950">Tenant Login</h2>
          <p className="mt-1 text-sm text-slate-600">Tenants can view their lease, payments, receipts, and maintenance history.</p>
          <div className="mt-5">
            <LoginForm providerId="tenant-credentials" redirectTo="/tenant/dashboard" submitLabel="Sign in as tenant" />
          </div>
        </section>
        <section className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-950">Submit Renter Application</h2>
          <p className="mt-1 text-sm text-slate-600">View vacant properties and submit a renter application without creating an account.</p>
          <a className="mt-5 inline-flex rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" href="/apply">
            View vacant properties
          </a>
        </section>
      </div>
    </div>
  );
}
