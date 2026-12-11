import type { Metadata } from "next";

import { AccountMenu } from "@/components/account-menu";
import { Header } from "@/components/layout/header";
import { LoginRequired } from "@/components/login-required";
import { getCurrentUser } from "@/lib/api/server";

export const metadata: Metadata = { title: "Profile" };

export default async function AccountPage() {
  const user = await getCurrentUser();
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-[720px] flex-1 px-6 py-10">
        {user ? (
          <>
            <h1 className="mb-8 text-[32px] leading-9 font-semibold">Profile</h1>
            <AccountMenu />
          </>
        ) : (
          <LoginRequired title="Profile" text="Log in to see your profile." />
        )}
      </main>
    </>
  );
}
