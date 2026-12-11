import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { HostNav } from "@/components/hosting/host-nav";
import { ReservationsTable } from "@/components/hosting/reservations-table";
import { LoginRequired } from "@/components/login-required";
import { getCurrentUser, serverApi } from "@/lib/api/server";
import { toISODate } from "@/lib/dates";

export const metadata: Metadata = { title: "Reservations" };

export default async function ReservationsPage() {
  const user = await getCurrentUser();
  // People become hosts by publishing a listing; until then, hosting starts with setup.
  if (user && !user.is_host) redirect("/become-a-host");
  const reservations = user
    ? ((await (await serverApi()).GET("/api/v1/host/reservations")).data ?? [])
    : [];
  const today = toISODate(new Date());
  const upcoming = reservations
    .filter((b) => b.status === "confirmed" && b.check_out > today)
    .sort((a, b) => a.check_in.localeCompare(b.check_in));
  const past = reservations
    .filter((b) => !(b.status === "confirmed" && b.check_out > today))
    .sort((a, b) => b.check_in.localeCompare(a.check_in));

  return (
    <>
      <HostNav />
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-10 md:px-10">
        {user ? (
          <>
            <h1 className="text-[32px] leading-9 font-semibold">Reservations</h1>
            <h2 className="mt-10 mb-4 text-[22px] font-semibold">Upcoming ({upcoming.length})</h2>
            <ReservationsTable bookings={upcoming} empty="No upcoming reservations." />
            <h2 className="mt-12 mb-4 text-[22px] font-semibold">
              Past and cancelled ({past.length})
            </h2>
            <ReservationsTable bookings={past} empty="No past reservations yet." />
          </>
        ) : (
          <LoginRequired title="Reservations" text="Log in to see reservations on your listings." />
        )}
      </main>
    </>
  );
}
