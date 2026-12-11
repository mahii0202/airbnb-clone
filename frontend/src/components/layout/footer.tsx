"use client";

import { Globe } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useApp } from "@/components/providers";
import { APP_NAME } from "@/config/site";

const COLUMNS = [
  {
    title: "Support",
    links: [
      "Help Centre",
      "Get help with a safety issue",
      "Anti-discrimination",
      "Cancellation options",
    ],
  },
  {
    title: "Hosting",
    links: [`${APP_NAME} your home`, "Hosting resources", "Community forum", "Hosting responsibly"],
  },
  { title: APP_NAME, links: ["Newsroom", "Careers", "Investors", "Gift cards"] },
];

export function Footer() {
  const { currency, openLocale } = useApp();
  // The listing setup is a focused, full-screen flow with its own bottom bar.
  if (usePathname().startsWith("/become-a-host")) return null;

  return (
    <footer className="mt-auto border-t border-line-soft bg-wash text-sm">
      <div className="mx-auto max-w-[1920px] px-6 md:px-10 xl:px-20">
        <div className="grid gap-6 border-b border-line py-12 md:grid-cols-3">
          {COLUMNS.map((column) => (
            <section key={column.title}>
              <h2 className="mb-3 font-semibold">{column.title}</h2>
              <ul className="space-y-3">
                {column.links.map((link) => (
                  <li key={link}>
                    <span className="cursor-default text-ink hover:underline">{link}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="flex flex-col-reverse gap-4 py-6 md:flex-row md:items-center md:justify-between">
          <p>
            © 2026 {APP_NAME} · <span className="hover:underline">Privacy</span> ·{" "}
            <span className="hover:underline">Terms</span>
          </p>
          <div className="flex items-center gap-5 font-semibold">
            <button
              onClick={() => openLocale("language")}
              className="flex items-center gap-2 hover:underline"
            >
              <Globe className="size-4" /> English (IN)
            </button>
            <button onClick={() => openLocale("currency")} className="hover:underline">
              {currency.symbol} {currency.code}
            </button>
            <Link
              href={`https://unsplash.com/?utm_source=${APP_NAME.toLowerCase()}&utm_medium=referral`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-normal hover:underline"
            >
              Photos from Unsplash
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
