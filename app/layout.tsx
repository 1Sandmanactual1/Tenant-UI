import type { Metadata } from "next";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/app/_logout-button";
import { authOptions } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rental Property Manager",
  description: "Phase 1 admin dashboard for rental property management."
};

export const dynamic = "force-dynamic";

const baseNavItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/properties", label: "Properties" },
  { href: "/tenants", label: "Tenants" },
  { href: "/leases", label: "Leases" },
  { href: "/leases/expiring", label: "Expiring" },
  { href: "/payments", label: "Payments" },
  { href: "/applications", label: "Applications" },
  { href: "/maintenance-tickets", label: "Maintenance" },
  { href: "/maintenance-request", label: "Public Request" }
];

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await getServerSession(authOptions);
  const isTenantSession = session?.user?.accountType === "tenant" || session?.user?.role === "tenant";
  const currentAdmin = session?.user?.id && !isTenantSession
    ? await prisma.adminUser.findUnique({ where: { id: session.user.id } })
    : null;
  const currentTenantUser = session?.user?.id && isTenantSession
    ? await prisma.tenantUser.findUnique({ where: { id: session.user.id }, include: { tenant: true } })
    : null;

  if (session && !isTenantSession && (!currentAdmin || currentAdmin.isDisabled)) {
    redirect("/api/auth/signout?callbackUrl=/login");
  }

  if (session && isTenantSession && (!currentTenantUser || currentTenantUser.status !== "active")) {
    redirect("/api/auth/signout?callbackUrl=/login");
  }

  const isOwner = currentAdmin?.role === "owner";
  const navItems = isOwner ? [...baseNavItems, { href: "/administrators", label: "Administrators" }] : baseNavItems;
  const accountName = currentAdmin?.name ?? currentAdmin?.email ?? "Account";
  const roleLabel = isOwner ? "Owner" : "Admin";
  const tenantName = currentTenantUser?.name ?? session?.user?.name ?? "Tenant";

  function AccountBlock() {
    return (
      <div className="text-right leading-tight">
        <Link className="block truncate text-xl font-semibold text-slate-950 hover:text-slate-700" href="/settings/account">
          {accountName}
        </Link>
        <div className="mt-1 text-sm text-slate-600">{roleLabel}</div>
      </div>
    );
  }

  return (
    <html lang="en">
      <body>
        <div className="min-h-screen">
          {session && !isTenantSession ? <aside className="fixed inset-y-0 hidden w-64 border-r border-slate-200 bg-white px-5 py-6 md:block">
            <Link href="/dashboard" className="block text-lg font-semibold text-slate-950">
              Rental Manager
            </Link>
            <nav className="mt-8 space-y-1">
              {navItems.map((item) => (
                <Link
                  className="block rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="mt-10 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Demo data is temporary until a production PostgreSQL database is connected.
            </div>
          </aside> : null}
          <div className={session && !isTenantSession ? "md:pl-64" : ""}>
            {session && !isTenantSession ? <header className="border-b border-slate-200 bg-white px-4 py-4 md:hidden">
              <div className="flex items-start justify-between gap-4">
                <Link href="/dashboard" className="text-base font-semibold">
                  Rental Manager
                </Link>
                <div className="flex shrink-0 items-start gap-3">
                  <AccountBlock />
                  <LogoutButton />
                </div>
              </div>
              <nav className="mt-3 flex gap-2 overflow-x-auto">
                {navItems.map((item) => (
                  <Link className="whitespace-nowrap rounded-md bg-slate-100 px-3 py-2 text-sm" href={item.href} key={item.href}>
                    {item.label}
                  </Link>
                ))}
              </nav>
            </header> : null}
            {session && !isTenantSession ? <header className="hidden items-center justify-end gap-4 border-b border-slate-200 bg-white px-6 py-3 md:flex">
              <AccountBlock />
              <LogoutButton />
            </header> : null}
            {session && isTenantSession ? <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-6 lg:px-8">
              <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
                <Link href="/tenant/dashboard" className="text-base font-semibold text-slate-950">
                  Tenant Portal
                </Link>
                <div className="flex items-center gap-4">
                  <div className="text-right text-xl font-semibold text-slate-950">{tenantName}</div>
                  <LogoutButton />
                </div>
              </div>
            </header> : null}
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
