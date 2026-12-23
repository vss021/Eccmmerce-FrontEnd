import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const API_ORIGIN = import.meta.env.VITE_API_URL || "";
const SESSION_FLAG = "ss_session";

let csrfToken = null;
let csrfPromise = null;
async function ensureCsrf() {
  if (csrfToken) return csrfToken;
  csrfPromise ??= fetch(`${API_ORIGIN}/api/v1/auth/csrf`, { credentials: "include" })
    .then((r) => r.json())
    .then((j) => (csrfToken = j.data.csrfToken))
    .finally(() => (csrfPromise = null));
  return csrfPromise;
}

export const session = {
  mark: () => {
    try {
      localStorage.setItem(SESSION_FLAG, "1");
    } catch {
      /* storage unavailable */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(SESSION_FLAG);
    } catch {
      /* storage unavailable */
    }
  },
  likely: () => {
    try {
      return localStorage.getItem(SESSION_FLAG) === "1";
    } catch {
      return false;
    }
  },
};

const raw = fetchBaseQuery({
  baseUrl: `${API_ORIGIN}/api/v1`,
  credentials: "include",
  prepareHeaders: (headers) => {
    if (csrfToken) headers.set("X-CSRF-Token", csrfToken);
    return headers;
  },
});

let refreshing = null;
const REFRESHABLE = new Set(["TOKEN_EXPIRED", "INVALID_TOKEN", "UNAUTHENTICATED"]);

/** Adds CSRF for writes and transparently refreshes an expired access token once. */
async function baseQuery(args, api, extra) {
  const method = typeof args === "string" ? "GET" : args.method || "GET";
  const url = typeof args === "string" ? args : args.url;
  if (method !== "GET") await ensureCsrf();
  let res = await raw(args, api, extra);

  if (res.error?.status === 403 && res.error.data?.error?.code === "CSRF_INVALID") {
    csrfToken = null;
    await ensureCsrf();
    res = await raw(args, api, extra);
  }

  const code = res.error?.data?.error?.code;
  if (res.error?.status === 401 && REFRESHABLE.has(code) && !url.startsWith("/auth/") && session.likely()) {
    await ensureCsrf();
    refreshing ??= raw({ url: "/auth/refresh", method: "POST" }, api, extra).finally(() => (refreshing = null));
    const r = await refreshing;
    if (!r.error) res = await raw(args, api, extra);
    else {
      session.clear();
      api.dispatch(baseApi.util.invalidateTags(["Me"]));
    }
  }
  return res;
}

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: [
    "Me",
    "Config",
    "Cart",
    "Wishlist",
    "Addresses",
    "Orders",
    "Order",
    "Products",
    "Product",
    "Reviews",
    "Questions",
    "Notifications",
    "Wallet",
    "Returns",
    "Sessions",
    "Tickets",
    "SellerProfile",
    "SellerProducts",
    "SellerOrders",
    "SellerReturns",
    "SellerEarnings",
    "SellerReviews",
    "Admin",
  ],
  endpoints: () => ({}),
});

/** Extracts a user-friendly message from an RTK Query error. */
export function errMsg(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return null;
  if (error.status === "FETCH_ERROR") return "Can't reach the server. Check your connection.";
  return error.data?.error?.message || error.error || fallback;
}

/** Field errors from a 422 response, keyed by path (for react-hook-form setError). */
export function fieldErrors(error) {
  return Object.fromEntries((error?.data?.error?.details || []).map((d) => [d.path, d.message]));
}

/** Unwraps the `{ success, data, meta }` envelope. */
export const unwrap = (r) => r.data;
export const unwrapWithMeta = (r) => ({ items: r.data, meta: r.meta });

/** Download a file (PDF/CSV) from an authenticated endpoint. */
export async function downloadFile(path, filename) {
  const res = await fetch(`${API_ORIGIN}/api/v1${path}`, { credentials: "include" });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new Error(j?.error?.message || "Download failed");
  }
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
