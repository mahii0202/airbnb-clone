"use client";

import Link from "next/link";

/** Shown when a page fails to render, e.g. the API is briefly unreachable. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start px-6 py-24">
      <h1 className="text-[40px] font-bold">Something went wrong</h1>
      <p className="mt-2 text-xl text-grey">
        We couldn&apos;t load this page. Please try again in a moment.
      </p>
      <div className="mt-8 flex gap-4">
        <button onClick={reset} className="rounded-lg bg-ink px-6 py-3 font-semibold text-white">
          Try again
        </button>
        <Link
          href="/"
          className="rounded-lg border border-ink px-6 py-3 font-semibold hover:bg-wash"
        >
          Go home
        </Link>
      </div>
    </main>
  );
}
