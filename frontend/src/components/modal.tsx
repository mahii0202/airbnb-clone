"use client";

import { Dialog as DialogPrimitive } from "radix-ui";
import { XIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type ModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
};

/** Airbnb-style modal: dimmed backdrop, close button top-left, centred title, divider. */
export function Modal({ open, onOpenChange, title, children, className, footer }: ModalProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[568px] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl bg-white text-ink shadow-[0_8px_28px_rgb(0_0_0/0.28)] outline-none data-open:animate-in data-open:slide-in-from-bottom-8 data-closed:animate-out data-closed:fade-out-0",
            className,
          )}
        >
          <header className="relative flex h-16 shrink-0 items-center justify-center border-b border-line-soft px-6">
            <DialogPrimitive.Close className="absolute left-6 flex size-8 items-center justify-center rounded-full hover:bg-wash">
              <XIcon className="size-4" strokeWidth={2.5} />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
            <DialogPrimitive.Title className="text-base font-bold">{title}</DialogPrimitive.Title>
          </header>
          <div className="overflow-y-auto p-6">{children}</div>
          {footer ? (
            <footer className="shrink-0 border-t border-line-soft px-6 py-4">{footer}</footer>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
