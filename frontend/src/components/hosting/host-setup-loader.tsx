"use client";

import dynamic from "next/dynamic";

// Browser-only: the setup restores its saved draft from localStorage on first render.
export const HostSetupLoader = dynamic(() => import("./host-setup"), {
  ssr: false,
  loading: () => <div className="min-h-[70vh]" />,
});
