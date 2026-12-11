"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/modal";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { key: "home", label: "Home", emoji: "🏡", live: true },
  { key: "experience", label: "Experience", emoji: "🎈", live: false },
  { key: "service", label: "Service", emoji: "🛎️", live: false },
] as const;

/** "What would you like to host?": homes go to the step-by-step listing setup, the rest are coming soon. */
export function HostStartModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [choice, setChoice] = useState<(typeof OPTIONS)[number]["key"]>("home");

  function next() {
    const option = OPTIONS.find((o) => o.key === choice)!;
    if (!option.live) {
      toast(`Hosting ${option.label.toLowerCase()}s is coming soon`);
      return;
    }
    onOpenChange(false);
    router.push("/become-a-host");
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="What would you like to host?"
      className="max-w-[1000px]"
      footer={
        <div className="flex justify-end">
          <button
            onClick={next}
            className="rounded-lg bg-ink px-8 py-3 text-base font-semibold text-white hover:bg-black"
          >
            Next
          </button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {OPTIONS.map(({ key, label, emoji }) => (
          <button
            key={key}
            onClick={() => setChoice(key)}
            aria-pressed={choice === key}
            className={cn(
              "flex aspect-[3/4] flex-col items-center justify-center gap-10 rounded-2xl border text-lg font-semibold transition-colors",
              choice === key ? "border-2 border-ink" : "border-[#b0b0b0] hover:border-ink",
            )}
          >
            <span aria-hidden className="text-[96px] leading-none">
              {emoji}
            </span>
            {label}
          </button>
        ))}
      </div>
    </Modal>
  );
}
