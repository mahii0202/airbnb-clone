"use client";

import { ChevronRight, Globe, Home, IdCard, LogOut, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { useApp } from "@/components/providers";

function Row({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="flex items-center gap-4 py-4 text-base">
      <Icon className="size-6" strokeWidth={1.5} />
      <span className="flex-1 text-left">{children}</span>
      <ChevronRight className="size-5 text-grey" />
    </span>
  );
}

/** The Profile tab on phones: the same actions as the header's user menu. */
export function AccountMenu() {
  const { user, openLocale, logout } = useApp();
  if (!user) return null;
  return (
    <div>
      <div className="mb-8 flex items-center gap-4 rounded-2xl p-6 shadow-[0_6px_16px_rgb(0_0_0/0.12)]">
        <span className="flex size-16 items-center justify-center rounded-full bg-ink text-2xl font-semibold text-white">
          {user.name[0]}
        </span>
        <span>
          <span className="block text-[22px] font-semibold">{user.name}</span>
          <span className="text-sm text-grey">{user.email}</span>
        </span>
      </div>
      <div className="divide-y divide-line-soft">
        <Link href={user.is_host ? "/hosting" : "/become-a-host"} className="block">
          <Row icon={Home}>{user.is_host ? "Manage listings" : "Become a host"}</Row>
        </Link>
        <button onClick={() => openLocale("language")} className="block w-full">
          <Row icon={Globe}>Languages &amp; currency</Row>
        </button>
        <Link href="/account/verify" className="block">
          <Row icon={IdCard}>Account settings</Row>
        </Link>
        <button onClick={logout} className="block w-full">
          <Row icon={LogOut}>Log out</Row>
        </button>
      </div>
    </div>
  );
}
