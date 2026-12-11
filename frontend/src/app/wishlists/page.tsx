import type { Metadata } from "next";

import { Header } from "@/components/layout/header";
import { LoginRequired } from "@/components/login-required";
import { WishlistGrid } from "@/components/trips/wishlist-grid";
import { getCurrentUser, serverApi } from "@/lib/api/server";

export const metadata: Metadata = { title: "Wishlists" };

export default async function WishlistsPage() {
  const user = await getCurrentUser();
  const saved = user ? (await (await serverApi()).GET("/api/v1/me/wishlist")).data : null;

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-6 py-10 md:px-10 xl:px-20">
        {saved ? (
          <>
            <h1 className="mb-8 text-[32px] leading-9 font-semibold">Wishlists</h1>
            <WishlistGrid listings={saved} />
          </>
        ) : (
          <LoginRequired title="Wishlists" text="Log in to see the places you've saved." />
        )}
      </main>
    </>
  );
}
