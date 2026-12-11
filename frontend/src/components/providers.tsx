"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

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
  /** Reload the signed-in user (e.g. after publishing a first listing makes them a host). */
  refreshUser: () => Promise<void>;
  currency: DisplayCurrency;
  currencies: Currency[];
  setCurrency: (code: string) => void;
  openLocale: (tab?: "language" | "currency") => void;
  savedIds: Set<number>;
  /** True once the user's saved listings have been loaded. */
  savedLoaded: boolean;
  toggleSaved: (listingId: number) => Promise<void>;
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

  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [savedLoaded, setSavedLoaded] = useState(false);

  // Load which listings the user has saved, so every heart shows the right state.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    api.GET("/api/v1/me/wishlist").then(({ data }) => {
      if (cancelled || !data) return;
      setSavedIds(new Set(data.map((l) => l.id)));
      setSavedLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const toggleSaved = useCallback(
    async (listingId: number) => {
      if (!user) {
        setAuthMode("login");
        return;
      }
      const saved = savedIds.has(listingId);
      // Update the heart straight away, and undo it if the request fails.
      const flip = (on: boolean) =>
        setSavedIds((prev) => {
          const next = new Set(prev);
          if (on) next.add(listingId);
          else next.delete(listingId);
          return next;
        });
      flip(!saved);
      const path = { params: { path: { listing_id: listingId } } };
      const { error } = saved
        ? await api.DELETE("/api/v1/me/wishlist/{listing_id}", path)
        : await api.PUT("/api/v1/me/wishlist/{listing_id}", path);
      if (error) {
        flip(saved);
        toast("Couldn't update your wishlist. Please try again.");
      } else {
        toast(saved ? "Removed from wishlist" : "Saved to wishlist");
      }
    },
    [user, savedIds],
  );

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

  const refreshUser = useCallback(async () => {
    const { data } = await api.GET("/api/v1/auth/me");
    setUser(data ?? null);
  }, []);

  const logout = useCallback(async () => {
    await api.POST("/api/v1/auth/logout");
    setUser(null);
    setSavedIds(new Set());
    setSavedLoaded(false);
    router.refresh();
  }, [router]);

  const value = useMemo<AppState>(
    () => ({
      user,
      setUser,
      openAuth: (mode = "login") => setAuthMode(mode),
      logout,
      refreshUser,
      currency,
      currencies,
      setCurrency,
      openLocale: (tab = "language") => setLocaleTab(tab),
      savedIds,
      savedLoaded,
      toggleSaved,
    }),
    [
      user,
      logout,
      refreshUser,
      currency,
      currencies,
      setCurrency,
      savedIds,
      savedLoaded,
      toggleSaved,
    ],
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
