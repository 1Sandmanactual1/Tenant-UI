"use client";

import { signOut } from "next-auth/react";

export function LogoutButton() {
  return (
    <button
      className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-950"
      onClick={() => signOut({ callbackUrl: "/login" })}
      type="button"
    >
      Logout
    </button>
  );
}
