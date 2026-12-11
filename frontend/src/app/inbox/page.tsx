import { MessageSquare } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Messages" };

export default function InboxPage() {
  return (
    <ComingSoon
      icon={MessageSquare}
      title="Messages"
      text="Messaging hosts and guests isn't available yet. Booking details are always on your Trips page."
    />
  );
}
