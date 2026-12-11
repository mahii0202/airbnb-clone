import { IdCard } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";

import { CreateListingButton } from "@/components/hosting/create-listing-button";
import { HostNav } from "@/components/hosting/host-nav";
import { ListingsTable } from "@/components/hosting/listings-table";
import { ReservationsTable } from "@/components/hosting/reservations-table";
import { LoginRequired } from "@/components/login-required";
import { getCurrentUser, serverApi } from "@/lib/api/server";
import { toISODate } from "@/lib/dates";

export const metadata: Metadata = { title: "Hosting" };

export default async function HostingPage() {
  const user = await getCurrentUser();
  // People become hosts by publishing a listing; until then, hosting starts with setup.
  if (user && !user.is_host) redirect("/become-a-host");
  if (!user) {
    return (
      <>
        <HostNav />
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-10 md:px-10">
          <LoginRequired title="Hosting" text="Log in to manage your listings and reservations." />
        </main>
      </>
    );
  }

  const api = await serverApi();
  const [{ data: listings }, { data: reservations }] = await Promise.all([
    api.GET("/api/v1/host/listings"),
    api.GET("/api/v1/host/reservations"),
  ]);
  const today = toISODate(new Date());
  const upcoming = (reservations ?? [])
    .filter((b) => b.status === "confirmed" && b.check_out > today)
    .sort((a, b) => a.check_in.localeCompare(b.check_in));

  return (
    <>
      <HostNav />
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-10 md:px-10">
        <h1 className="text-[32px] leading-9 font-semibold">
          Welcome back, {user.name.split(" ")[0]}
        </h1>

        <div className="mt-6 flex items-start gap-4 rounded-2xl border border-line p-5">
          <IdCard className="mt-0.5 size-6 shrink-0" strokeWidth={1.5} />
          <p className="text-sm">
            <strong>Identity verification — coming soon.</strong> Hosts will be asked to confirm
            their identity before listings go live. For now, listings are published straight away.{" "}
            <Link href="/account/verify" className="font-semibold underline">
              Learn more
            </Link>
          </p>
        </div>

        <section className="mt-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[22px] font-semibold">Upcoming reservations</h2>
            <Link href="/hosting/reservations" className="text-sm font-semibold underline">
              All reservations ({reservations?.length ?? 0})
            </Link>
          </div>
          <ReservationsTable
            bookings={upcoming.slice(0, 8)}
            empty="You don't have any upcoming guests."
          />
        </section>

        <section className="mt-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[22px] font-semibold">Your listings</h2>
            <CreateListingButton />
          </div>
          {listings && listings.length ? (
            <ListingsTable listings={listings} />
          ) : (
            <p className="rounded-2xl bg-wash p-8 text-base text-grey">
              You haven&apos;t listed a place yet. Create your first listing to start hosting.
            </p>
          )}
        </section>
      </main>
    </>
  );
}
