"use client";

import { Heart, MessageSquare, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useApp } from "@/components/providers";
import { cn } from "@/lib/utils";

/** Airbnb-style tab bar shown on phones (in its own icon set, not Airbnb's logo shapes). */
function TripsIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path d="M12 21s-6-5.33-6-11a6 6 0 1 1 12 0c0 5.67-6 11-6 11Z" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.25" />
    </svg>
  );
}

// Listing and checkout pages have their own bottom bar (price + Reserve), as on Airbnb.
const HIDDEN_ON = [/^\/rooms\//, /^\/book\//, /^\/become-a-host/];

export function MobileNav() {
  const pathname = usePathname();
  const { user, openAuth } = useApp();
  const [visible, setVisible] = useState(true);

  // Slide away while scrolling down, come back when scrolling up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setVisible(y < last || y < 80);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (HIDDEN_ON.some((re) => re.test(pathname))) return null;

  const tabs = [
    { href: "/", label: "Explore", icon: Search, active: pathname === "/" },
    { href: "/wishlists", label: "Wishlists", icon: Heart, active: pathname === "/wishlists" },
    ...(user
      ? [
          {
            href: "/trips",
            label: "Trips",
            icon: TripsIcon,
            active: pathname.startsWith("/trips"),
          },
          { href: "/inbox", label: "Messages", icon: MessageSquare, active: pathname === "/inbox" },
          { href: "/account", label: "Profile", icon: UserRound, active: pathname === "/account" },
        ]
      : []),
  ];

  return (
    <>
      {/* Keeps the footer clear of the fixed bar. */}
      <div aria-hidden className="h-16 md:hidden" />
      <nav
        aria-label="Main"
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 border-t border-line-soft bg-white pb-[env(safe-area-inset-bottom)] transition-transform duration-300 md:hidden",
          !visible && "translate-y-full",
        )}
      >
        <ul className="mx-auto flex h-16 max-w-md items-center justify-around">
          {tabs.map(({ href, label, icon: Icon, active }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex w-16 flex-col items-center gap-1 text-[10px] font-semibold",
                  active ? "text-rausch" : "text-grey",
                )}
              >
                <Icon className="size-6" strokeWidth={active ? 2.25 : 1.75} />
                {label}
              </Link>
            </li>
          ))}
          {user ? null : (
            <li>
              <button
                onClick={() => openAuth("login")}
                className="flex w-16 flex-col items-center gap-1 text-[10px] font-semibold text-grey"
              >
                <UserRound className="size-6" strokeWidth={1.75} />
                Log in
              </button>
            </li>
          )}
        </ul>
      </nav>
    </>
  );
}
