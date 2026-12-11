import createClient from "openapi-fetch";

import type { components, paths } from "./schema";

export type Schemas = components["schemas"];
export type User = Schemas["UserOut"];

// Browser-side client. Paths already start with /api/v1, and requests go to this site,
// which proxies them to the backend, so the session cookie is sent automatically.
export const api = createClient<paths>({ baseUrl: "" });

type ErrorBody = { error?: { code?: string; message?: string } };

/** The message from the backend's error envelope, or a generic fallback. */
export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
  return (error as ErrorBody | undefined)?.error?.message ?? fallback;
}
