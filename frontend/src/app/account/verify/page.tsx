import { IdCard } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Identity verification" };

export default function VerifyPage() {
  return (
    <ComingSoon
      icon={IdCard}
      title="Identity verification"
      text="Verifying your identity with an official ID isn't available yet. You can book and host without it for now."
    />
  );
}
