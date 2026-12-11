import type { Metadata } from "next";

import { Header } from "@/components/layout/header";
import { LoginRequired } from "@/components/login-required";
import { TripsView } from "@/components/trips/trips-view";
import { getCurrentUser, serverApi } from "@/lib/api/server";

export const metadata: Metadata = { title: "Trips" };

export default async function TripsPage() {
  const user = await getCurrentUser();
  const trips = user ? (await (await serverApi()).GET("/api/v1/me/trips")).data : null;

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-6 py-10 md:px-10 xl:px-20">
        {trips ? (
          <TripsView trips={trips} />
        ) : (
          <LoginRequired title="Trips" text="Log in to see your upcoming and past trips." />
        )}
      </main>
    </>
  );
}
