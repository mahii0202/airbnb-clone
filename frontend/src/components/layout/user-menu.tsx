"use client";

import { CircleHelp, CircleUserRound, Globe, Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { HostStartModal } from "@/components/hosting/host-start-modal";
import { useApp } from "@/components/providers";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const itemClass = "cursor-pointer rounded-none px-4 py-3 text-sm focus:bg-wash";
const comingSoon = () => toast("Coming soon");

/** Right side of the header. `hosting`: shown on host pages, links back to travelling. */
export function UserMenu({ hosting = false }: { hosting?: boolean }) {
  const { user, openAuth, logout, openLocale } = useApp();
  // Guests who don't host yet choose what to host first, as on Airbnb.
  const [hostStart, setHostStart] = useState(false);
  const becomeHost = !hosting && !user?.is_host;

  return (
    <div className="flex items-center gap-1">
      <HostStartModal open={hostStart} onOpenChange={setHostStart} />
      <Link
        href={hosting ? "/" : user?.is_host ? "/hosting" : "/become-a-host"}
        onClick={(e) => {
          if (!user) {
            e.preventDefault();
            openAuth("login");
          } else if (becomeHost) {
            e.preventDefault();
            setHostStart(true);
          }
        }}
        className="hidden rounded-full px-4 py-3 text-[15px] font-semibold hover:bg-wash lg:block"
      >
        {hosting ? "Switch to travelling" : user?.is_host ? "Switch to hosting" : "Become a host"}
      </Link>
      {user ? (
        <Link
          href="/trips"
          aria-label="Your trips"
          className="flex size-10 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white"
        >
          {user.name.charAt(0).toUpperCase()}
        </Link>
      ) : (
        <button
          aria-label="Log in or sign up"
          onClick={() => openAuth("login")}
          className="flex size-10 items-center justify-center rounded-full bg-wash hover:bg-line-soft"
        >
          <CircleUserRound className="size-5" strokeWidth={1.75} />
        </button>
      )}

      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          aria-label="Main menu"
          className="flex size-10 items-center justify-center overflow-hidden rounded-full bg-wash outline-none hover:bg-line-soft data-[state=open]:shadow-card"
        >
          <Menu className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={8}
          className="w-64 rounded-xl border-0 py-2 shadow-menu ring-0"
        >
          {user ? (
            <>
              <DropdownMenuItem asChild className={itemClass}>
                <Link href="/wishlists">Wishlists</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className={itemClass}>
                <Link href="/trips">Trips</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className={itemClass}>
                <Link href="/inbox">Messages</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-2" />
              <DropdownMenuItem asChild className={itemClass}>
                <Link href="/account/verify">Account settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem className={itemClass} onSelect={() => openLocale("language")}>
                Languages &amp; currency
              </DropdownMenuItem>
              <DropdownMenuItem className={itemClass} onSelect={comingSoon}>
                Help Centre
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-2" />
              {user.is_host ? (
                <DropdownMenuItem asChild className={itemClass}>
                  <Link href="/hosting">Manage listings</Link>
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem asChild className={`${itemClass} block`}>
                  <Link
                    href="/become-a-host"
                    onClick={(e) => {
                      e.preventDefault();
                      setHostStart(true);
                    }}
                  >
                    <span className="block font-semibold">Become a host</span>
                    <span className="mt-0.5 block text-xs text-grey">
                      It&apos;s easy to start hosting and earn extra income.
                    </span>
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem className={itemClass} onSelect={() => logout()}>
                Log out
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem className={itemClass} onSelect={() => openLocale("language")}>
                <Globe className="size-4" /> Languages &amp; currency
              </DropdownMenuItem>
              <DropdownMenuItem className={itemClass} onSelect={comingSoon}>
                <CircleHelp className="size-4" /> Help Centre
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-2" />
              <DropdownMenuItem className={`${itemClass} block`} onSelect={() => openAuth("login")}>
                <span className="block font-semibold">Become a host</span>
                <span className="mt-0.5 block text-xs text-grey">
                  It&apos;s easy to start hosting and earn extra income.
                </span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-2" />
              <DropdownMenuItem className={itemClass} onSelect={comingSoon}>
                Refer a host
              </DropdownMenuItem>
              <DropdownMenuItem className={itemClass} onSelect={comingSoon}>
                Find a co-host
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-2" />
              <DropdownMenuItem className={itemClass} onSelect={() => openAuth("login")}>
                Log in or sign up
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
