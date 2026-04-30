"use client";

import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { FormEvent, useState } from "react";

export function LoginForm({
  providerId,
  redirectTo,
  submitLabel
}: {
  providerId: "credentials" | "tenant-credentials";
  redirectTo: string;
  submitLabel: string;
}) {
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const result = await signIn(providerId, {
      email: formData.get("email"),
      password: formData.get("password"),
      callbackUrl: searchParams.get("callbackUrl") ?? redirectTo,
      redirect: false
    });

    setPending(false);

    if (result?.error) {
      setError("Invalid email or password.");
      return;
    }

    window.location.href = result?.url ?? redirectTo;
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" required type="email" autoComplete="email" />
      </div>
      <div>
        <label htmlFor="password">Password</label>
        <input id="password" name="password" required type="password" autoComplete="current-password" />
      </div>
      {error ? <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div> : null}
      <button className="w-full rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Signing in..." : submitLabel}
      </button>
    </form>
  );
}
