import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { changeOwnPassword, updateOwnAccount } from "@/lib/account-actions";
import { prisma } from "@/lib/prisma";

export default async function AccountSettingsPage({
  searchParams
}: {
  searchParams: Promise<{ accountSaved?: string; accountError?: string }>;
}) {
  const [session, query] = await Promise.all([getServerSession(authOptions), searchParams]);
  if (!session?.user?.id) redirect("/login");

  const admin = await prisma.adminUser.findUnique({ where: { id: session.user.id } });
  if (!admin || admin.isDisabled) redirect("/login");

  const roleLabel = admin.role === "owner" ? "Owner" : "Admin";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Account Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Update your {roleLabel.toLowerCase()} profile and password.
        </p>
      </div>

      {query.accountSaved ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{query.accountSaved}</div>
      ) : null}
      {query.accountError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-900">{query.accountError}</div>
      ) : null}

      <section className="rounded-md border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-950">Profile</h2>
            <p className="mt-1 text-sm text-slate-600">{roleLabel} account</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium uppercase tracking-wide text-slate-700">
            {admin.role}
          </span>
        </div>
        <form action={updateOwnAccount} className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            Name
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              defaultValue={admin.name ?? ""}
              name="name"
              placeholder="Your name"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Email
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              defaultValue={admin.email}
              name="email"
              required
              type="email"
            />
          </label>
          <div className="md:col-span-2">
            <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">
              Save account
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-950">Change Password</h2>
        <p className="mt-1 text-sm text-slate-600">Password changes require your current password.</p>
        <form action={changeOwnPassword} className="mt-5 grid gap-4 md:grid-cols-3">
          <label className="block text-sm font-medium text-slate-700">
            Current password
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" name="currentPassword" required type="password" />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            New password
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" minLength={8} name="newPassword" required type="password" />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Confirm new password
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" minLength={8} name="confirmPassword" required type="password" />
          </label>
          <div className="md:col-span-3">
            <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">
              Change password
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
