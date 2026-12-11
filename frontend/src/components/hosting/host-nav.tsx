"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/layout/logo";
import { UserMenu } from "@/components/layout/user-menu";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/hosting", label: "Today" },
  { href: "/hosting/reservations", label: "Reservations" },
  { href: "/hosting/listings/new", label: "New listing" },
];

/** Header used on hosting pages, with the host's own sections in the middle. */
export function HostNav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-line-soft bg-white">
      <div className="mx-auto grid h-20 max-w-[1920px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 md:px-10 xl:px-20">
        <Logo />
        <nav aria-label="Hosting" className="hidden gap-2 md:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className={cn(
                "relative rounded-full px-4 py-2 text-base",
                pathname === link.href ? "font-semibold" : "text-grey hover:bg-wash hover:text-ink",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex justify-end">
          <UserMenu hosting />
        </div>
      </div>
    </header>
  );
}
