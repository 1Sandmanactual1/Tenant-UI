import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import {
  createAdmin,
  deleteAdmin,
  resetAdminPassword,
  setAdminDisabled,
  updateAdmin
} from "@/lib/account-actions";
import { authOptions } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

export default async function AdministratorsPage({
  searchParams
}: {
  searchParams: Promise<{ adminSaved?: string; adminError?: string }>;
}) {
  const [session, query] = await Promise.all([getServerSession(authOptions), searchParams]);
  if (!session?.user?.id) redirect("/login");

  const currentAdmin = await prisma.adminUser.findUnique({ where: { id: session.user.id } });
  if (!currentAdmin || currentAdmin.role !== "owner") redirect("/dashboard?unauthorized=administrators");

  const admins = await prisma.adminUser.findMany({
    orderBy: [{ role: "desc" }, { email: "asc" }]
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Administrators</h1>
        <p className="mt-1 text-sm text-slate-600">
          Owner-only user management for staff admin accounts.
        </p>
      </div>

      {query.adminSaved ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{query.adminSaved}</div>
      ) : null}
      {query.adminError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-900">{query.adminError}</div>
      ) : null}

      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-950">Create Admin</h2>
        <p className="mt-1 text-sm text-slate-600">Owners can create staff admins. Owner accounts are created through seed or direct database administration.</p>
        <form action={createAdmin} className="mt-5 grid gap-4 md:grid-cols-3">
          <label className="block text-sm font-medium text-slate-700">
            Name
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" name="name" placeholder="Staff name" />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Email
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" name="email" required type="email" />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Temporary password
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" minLength={8} name="password" required type="password" />
          </label>
          <div className="md:col-span-3">
            <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">
              Create admin
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-4">
        {admins.map((admin) => {
          const isOwner = admin.role === "owner";
          const updateAdminWithId = updateAdmin.bind(null, admin.id);
          const resetAdminPasswordWithId = resetAdminPassword.bind(null, admin.id);
          const disableAdminWithId = setAdminDisabled.bind(null, admin.id, true);
          const enableAdminWithId = setAdminDisabled.bind(null, admin.id, false);
          const deleteAdminWithId = deleteAdmin.bind(null, admin.id);

          return (
            <div className="rounded-md border border-slate-200 bg-white p-5" key={admin.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-slate-950">{admin.name ?? admin.email}</h2>
                  <p className="truncate text-sm text-slate-600">{admin.email}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium uppercase tracking-wide text-slate-700">
                    {admin.role}
                  </span>
                  {admin.isDisabled ? (
                    <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">Disabled</span>
                  ) : (
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">Active</span>
                  )}
                </div>
              </div>

              {isOwner ? (
                <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  Owner accounts are protected. Use Account Settings while signed in as the owner to change owner name, email, or password.
                </div>
              ) : (
                <div className="mt-5 grid gap-5 lg:grid-cols-[2fr_1fr]">
                  <form action={updateAdminWithId} className="grid gap-4 md:grid-cols-2">
                    <label className="block text-sm font-medium text-slate-700">
                      Name
                      <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" defaultValue={admin.name ?? ""} name="name" />
                    </label>
                    <label className="block text-sm font-medium text-slate-700">
                      Email
                      <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" defaultValue={admin.email} name="email" required type="email" />
                    </label>
                    <div className="md:col-span-2">
                      <button className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800" type="submit">
                        Save admin
                      </button>
                    </div>
                  </form>

                  <div className="space-y-3">
                    <form action={resetAdminPasswordWithId} className="flex flex-wrap gap-2">
                      <input
                        className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
                        minLength={8}
                        name="password"
                        placeholder="New password"
                        required
                        type="password"
                      />
                      <button className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800" type="submit">
                        Reset
                      </button>
                    </form>
                    <div className="flex flex-wrap gap-2">
                      <form action={admin.isDisabled ? enableAdminWithId : disableAdminWithId}>
                        <button className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800" type="submit">
                          {admin.isDisabled ? "Enable" : "Disable"}
                        </button>
                      </form>
                      <form action={deleteAdminWithId}>
                        <button className="rounded-md border border-red-300 px-3 py-2 text-sm font-medium text-red-700" type="submit">
                          Delete
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
