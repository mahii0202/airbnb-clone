"use client";

import { useApp } from "@/components/providers";

/** Shown on pages that need an account. Logging in refreshes the page with the user's data. */
export function LoginRequired({ title, text }: { title: string; text: string }) {
  const { openAuth } = useApp();
  return (
    <div className="max-w-md py-10">
      <h1 className="text-[32px] leading-9 font-semibold">{title}</h1>
      <p className="mt-3 mb-8 text-base text-grey">{text}</p>
      <button
        onClick={() => openAuth("login")}
        className="btn-brand rounded-lg px-6 py-3.5 text-base"
      >
        Log in
      </button>
    </div>
  );
}
