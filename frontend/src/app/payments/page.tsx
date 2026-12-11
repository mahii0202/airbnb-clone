import { CreditCard } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Payments" };

export default function PaymentsPage() {
  return (
    <ComingSoon
      icon={CreditCard}
      title="Payments & payouts"
      text="Real payments aren't connected yet. Bookings are confirmed without charging a card."
    />
  );
}
