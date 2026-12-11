import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Toaster } from "sonner";

import { Footer } from "@/components/layout/footer";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Providers, type Currency } from "@/components/providers";
import { APP_DESCRIPTION, APP_NAME, BACKEND_URL, CURRENCY_COOKIE } from "@/config/site";
import { getCurrentUser } from "@/lib/api/server";

import { appFont } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${APP_NAME} | ${APP_DESCRIPTION}`, template: `%s · ${APP_NAME}` },
  description: APP_DESCRIPTION,
};

async function getCurrencies(): Promise<Currency[]> {
  try {
    // Rates change rarely, so this list is cached for an hour.
    const res = await fetch(`${BACKEND_URL}/api/v1/currencies`, { next: { revalidate: 3600 } });
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, currencies, cookieStore] = await Promise.all([
    getCurrentUser(),
    getCurrencies(),
    cookies(),
  ]);

  return (
    <html lang="en-IN" className={`${appFont.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col overflow-x-clip">
        <Providers
          initialUser={user}
          currencies={currencies}
          initialCurrency={cookieStore.get(CURRENCY_COOKIE)?.value ?? "INR"}
        >
          {children}
          <Footer />
          <MobileNav />
        </Providers>
        <Toaster
          position="bottom-center"
          toastOptions={{ className: "!rounded-lg !bg-ink !text-white !border-0 !font-sans" }}
        />
      </body>
    </html>
  );
}
