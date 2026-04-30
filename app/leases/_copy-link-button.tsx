"use client";

import { useState } from "react";

export function CopyLinkButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button
      className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-950 hover:bg-slate-50"
      onClick={copyLink}
      type="button"
    >
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}
