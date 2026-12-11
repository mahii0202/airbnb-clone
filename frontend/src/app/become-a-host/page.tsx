import type { Metadata } from "next";

import { HostSetupLoader } from "@/components/hosting/host-setup-loader";
import { Header } from "@/components/layout/header";
import { LoginRequired } from "@/components/login-required";
import { getCurrentUser, serverApi } from "@/lib/api/server";

export const metadata: Metadata = { title: "Set up your listing" };

export default async function BecomeAHostPage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <>
        <Header />
        <main className="mx-auto w-full max-w-[1120px] flex-1 px-6 py-10 md:px-10 xl:px-0">
          <LoginRequired
            title="Become a host"
            text="Log in or sign up to list your place. It only takes a few minutes."
          />
        </main>
      </>
    );
  }

  const api = await serverApi();
  const [{ data: amenities }, { data: destinations }] = await Promise.all([
    api.GET("/api/v1/amenities"),
    api.GET("/api/v1/destinations"),
  ]);
  return <HostSetupLoader amenities={amenities ?? []} destinations={destinations ?? []} />;
}
