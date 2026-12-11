"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { HostStartModal } from "./host-start-modal";

export function CreateListingButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-full bg-wash px-4 py-2.5 text-sm font-semibold hover:bg-line-soft"
      >
        <Plus className="size-4" /> Create listing
      </button>
      <HostStartModal open={open} onOpenChange={setOpen} />
    </>
  );
}
