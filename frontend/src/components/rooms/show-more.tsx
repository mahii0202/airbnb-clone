"use client";

import { ChevronRight } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Modal } from "@/components/modal";

/** A trigger button that opens its content in an Airbnb-style modal. */
export function ShowMore({
  label,
  title,
  children,
  variant = "link",
  wide,
}: {
  label: string;
  title: string;
  children: ReactNode;
  variant?: "link" | "button";
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={
          variant === "button"
            ? "rounded-lg bg-wash px-6 py-3 text-base font-semibold hover:bg-line-soft"
            : "flex items-center gap-1 text-base font-semibold underline"
        }
      >
        {label}
        {variant === "link" ? <ChevronRight className="size-4" /> : null}
      </button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={title}
        className={wide ? "max-w-[1032px]" : undefined}
      >
        {children}
      </Modal>
    </>
  );
}
