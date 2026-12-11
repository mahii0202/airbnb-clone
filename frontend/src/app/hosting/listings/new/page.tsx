import type { Metadata } from "next";

import { HostNav } from "@/components/hosting/host-nav";
import { ListingEditor } from "@/components/hosting/listing-editor";
import { LoginRequired } from "@/components/login-required";
import { getCurrentUser, serverApi } from "@/lib/api/server";

export const metadata: Metadata = { title: "New listing" };

export default async function NewListingPage() {
  const user = await getCurrentUser();
  const api = await serverApi();
  const [{ data: amenities }, { data: categories }] = await Promise.all([
    api.GET("/api/v1/amenities"),
    api.GET("/api/v1/categories"),
  ]);

  return (
    <>
      <HostNav />
      <main className="mx-auto w-full max-w-[880px] flex-1 px-6 py-10 md:px-10">
        {user ? (
          <ListingEditor amenities={amenities ?? []} categories={categories ?? []} />
        ) : (
          <LoginRequired title="Become a host" text="Log in or sign up to list your place." />
        )}
      </main>
    </>
  );
}
