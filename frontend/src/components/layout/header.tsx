"use client";

import { BellRing, House, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { MobileSearch } from "@/components/search/mobile-search";
import { CompactSearch, SearchBar } from "@/components/search/search-bar";
import { cn } from "@/lib/utils";

import { Logo } from "./logo";
import { UserMenu } from "./user-menu";

type Panel = "where" | "when" | "who";

const TABS = [
  { label: "Homes", icon: House, live: true },
  { label: "Experiences", icon: Sparkles, live: false },
  { label: "Services", icon: BellRing, live: false },
];

function Tabs() {
  return (
    <nav aria-label="What to book" className="flex items-center gap-4">
      {TABS.map(({ label, icon: Icon, live }) => (
        <button
          key={label}
          onClick={() => !live && toast(`${label} are coming soon`)}
          aria-current={live ? "page" : undefined}
          className={cn(
            "relative flex h-12 items-center gap-2 px-2 text-base",
            live
              ? "font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-1 after:h-[3px] after:rounded after:bg-ink"
              : "text-grey hover:text-ink",
          )}
        >
          <Icon className="size-6" strokeWidth={1.75} />
          {label}
        </button>
      ))}
    </nav>
  );
}

/**
 * Sticky site header. "expanded": the big search bar shows at the top of the page and folds
 * into the small pill once the visitor scrolls (home and search pages). "compact": only the
 * pill, which opens the big bar on click (all other pages).
 */
export function Header({ mode = "compact" }: { mode?: "expanded" | "compact" }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<Panel | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      setOpen(null); // scrolling folds an opened bar back into the pill
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const showFull = open !== null || (mode === "expanded" && !scrolled);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 border-b border-line-soft bg-white",
          showFull && "bg-gradient-to-b from-white to-[#f9f9f9]",
        )}
      >
        <div className="mx-auto grid h-20 max-w-[1920px] grid-cols-[1fr_auto] items-center gap-4 px-6 md:grid-cols-[1fr_auto_1fr] md:px-10 xl:px-20">
          <Logo />
          <div className="hidden md:block">
            {showFull ? <Tabs /> : <CompactSearch onOpen={setOpen} />}
          </div>
          <div className="flex justify-end">
            <UserMenu />
          </div>
        </div>
        {showFull ? (
          <div className="hidden px-6 pb-6 md:block">
            {/* key: reopening from the pill starts the bar on the panel that was clicked */}
            <SearchBar key={open ?? "idle"} autoFocus={open} onDone={() => setOpen(null)} />
          </div>
        ) : null}
        <div className="px-6 pb-4 md:hidden">
          <MobileSearch />
        </div>
      </header>
      {open !== null ? (
        <div
          aria-hidden="true"
          onClick={() => setOpen(null)}
          className="fixed inset-0 z-30 bg-black/25"
        />
      ) : null}
    </>
  );
}
