"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { AuthModal } from "@/components/auth/auth-modal";
import { LocaleModal } from "@/components/locale/locale-modal";
import { CURRENCY_COOKIE } from "@/config/site";
import { api, type Schemas, type User } from "@/lib/api/client";
import { INR, type DisplayCurrency } from "@/lib/money";

export type Currency = Schemas["CurrencyOut"];
type AuthMode = "login" | "signup";

type AppState = {
  user: User | null;
  setUser: (user: User | null) => void;
  openAuth: (mode?: AuthMode) => void;
  logout: () => Promise<void>;
  currency: DisplayCurrency;
  currencies: Currency[];
  setCurrency: (code: string) => void;
  openLocale: (tab?: "language" | "currency") => void;
};

const AppContext = createContext<AppState | null>(null);

/** Holds the signed-in user and the display currency, and owns the app-wide modals. */
export function Providers({
  initialUser,
  currencies,
  initialCurrency,
  children,
}: {
  initialUser: User | null;
  currencies: Currency[];
  initialCurrency: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState(initialUser);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [localeTab, setLocaleTab] = useState<"language" | "currency" | null>(null);
  const [currencyCode, setCurrencyCode] = useState(initialCurrency);

  const currency = currencies.find((c) => c.code === currencyCode) ?? INR;

  const setCurrency = useCallback(
    (code: string) => {
      // A year-long cookie, so server-rendered pages can format prices the same way.
      document.cookie = `${CURRENCY_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
      setCurrencyCode(code);
      router.refresh();
    },
    [router],
  );

  const logout = useCallback(async () => {
    await api.POST("/api/v1/auth/logout");
    setUser(null);
    router.refresh();
  }, [router]);

  const value = useMemo<AppState>(
    () => ({
      user,
      setUser,
      openAuth: (mode = "login") => setAuthMode(mode),
      logout,
      currency,
      currencies,
      setCurrency,
      openLocale: (tab = "language") => setLocaleTab(tab),
    }),
    [user, logout, currency, currencies, setCurrency],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <AuthModal mode={authMode} onModeChange={setAuthMode} />
      <LocaleModal tab={localeTab} onTabChange={setLocaleTab} />
    </AppContext.Provider>
  );
}

export function useApp() {
  const state = useContext(AppContext);
  if (!state) throw new Error("useApp must be used inside <Providers>");
  return state;
}
