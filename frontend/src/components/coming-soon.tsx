import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { Header } from "@/components/layout/header";

/** Placeholder for features that are out of scope for now (messaging, ID checks, payments). */
export function ComingSoon({
  icon: Icon,
  title,
  text,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
}) {
  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-6 py-16 md:px-10 xl:px-0">
        <h1 className="mb-10 text-[32px] leading-9 font-semibold">{title}</h1>
        <div className="flex max-w-xl flex-col items-start gap-4 rounded-2xl border border-line p-8">
          <Icon className="size-10" strokeWidth={1.25} />
          <p className="text-[22px] font-semibold">Coming soon</p>
          <p className="text-base text-grey">{text}</p>
          <Link
            href="/"
            className="mt-2 rounded-lg border border-ink px-5 py-3 text-base font-semibold hover:bg-wash"
          >
            Back to exploring
          </Link>
        </div>
      </main>
    </>
  );
}
