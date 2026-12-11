import createClient from "openapi-fetch";
import { cookies } from "next/headers";

import { BACKEND_URL } from "@/config/site";

import type { User } from "./client";
import type { paths } from "./schema";

/**
 * Server-side client for Server Components. It calls the backend directly and forwards the
 * visitor's cookies, so the backend sees the same session as the browser would.
 */
export async function serverApi() {
  const cookieHeader = (await cookies()).toString();
  return createClient<paths>({
    baseUrl: BACKEND_URL,
    headers: cookieHeader ? { cookie: cookieHeader } : {},
    cache: "no-store",
  });
}

/** The logged-in user, or null. Never throws, so a backend hiccup doesn't break the page. */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const { data } = await (await serverApi()).GET("/api/v1/auth/me");
    return data ?? null;
  } catch {
    return null;
  }
}
