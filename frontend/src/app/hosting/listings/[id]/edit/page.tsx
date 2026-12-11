import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { HostNav } from "@/components/hosting/host-nav";
import { ListingEditor } from "@/components/hosting/listing-editor";
import { LoginRequired } from "@/components/login-required";
import { getCurrentUser, serverApi } from "@/lib/api/server";

export const metadata: Metadata = { title: "Edit listing" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const user = await getCurrentUser();
  const api = await serverApi();
  const [{ data: listing }, { data: amenities }, { data: categories }] = await Promise.all([
    api.GET("/api/v1/listings/{listing_id}", { params: { path: { listing_id: Number(id) } } }),
    api.GET("/api/v1/amenities"),
    api.GET("/api/v1/categories"),
  ]);
  // Only the listing's own host may edit it (the API enforces this too).
  if (user && (!listing || listing.host.id !== user.id)) notFound();

  return (
    <>
      <HostNav />
      <main className="mx-auto w-full max-w-[880px] flex-1 px-6 py-10 md:px-10">
        {user && listing ? (
          <ListingEditor
            listing={listing}
            amenities={amenities ?? []}
            categories={categories ?? []}
          />
        ) : (
          <LoginRequired title="Edit listing" text="Log in as the host to edit this listing." />
        )}
      </main>
    </>
  );
}
