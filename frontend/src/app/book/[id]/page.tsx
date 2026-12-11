import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Header } from "@/components/layout/header";
import { LoginRequired } from "@/components/login-required";
import { Checkout } from "@/components/trips/checkout";
import { getCurrentUser, serverApi } from "@/lib/api/server";

export const metadata: Metadata = { title: "Confirm and pay" };

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const api = await serverApi();
  const listingId = Number(id);
  const [user, { data: listing }, { data: availability }] = await Promise.all([
    getCurrentUser(),
    api.GET("/api/v1/listings/{listing_id}", { params: { path: { listing_id: listingId } } }),
    api.GET("/api/v1/listings/{listing_id}/availability", {
      params: { path: { listing_id: listingId } },
    }),
  ]);
  if (!listing) notFound();

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-[1120px] flex-1 px-6 py-10 md:px-16 xl:px-0">
        {user ? (
          <Checkout listing={listing} booked={availability?.booked ?? []} />
        ) : (
          <LoginRequired
            title="Log in to book"
            text="You need an account to confirm a booking. Use one of the demo accounts to try it."
          />
        )}
      </main>
    </>
  );
}
