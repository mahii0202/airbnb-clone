"use client";

import { toast } from "sonner";

import { cn } from "@/lib/utils";

import { Logo } from "./logo";
import { UserMenu } from "./user-menu";

const TABS = [
  { key: "homes", label: "Homes", live: true },
  { key: "experiences", label: "Experiences", live: false },
  { key: "services", label: "Services", live: false },
];

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line-soft bg-[#fbfbfb]">
      <div className="mx-auto grid h-20 max-w-[1920px] grid-cols-[1fr_auto_1fr] items-center px-6 md:px-10 xl:px-20">
        <Logo />
        <nav aria-label="What to book" className="hidden items-center gap-2 md:flex">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => !tab.live && toast(`${tab.label} are coming soon`)}
              aria-current={tab.live ? "page" : undefined}
              className={cn(
                "relative px-3 py-2 text-base",
                tab.live
                  ? "font-semibold text-ink after:absolute after:inset-x-3 after:-bottom-1 after:h-0.5 after:rounded after:bg-ink"
                  : "text-grey hover:text-ink",
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="flex justify-end">
          <UserMenu />
        </div>
      </div>
      {children}
    </header>
  );
}
