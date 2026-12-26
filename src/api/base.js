import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const API_ORIGIN = import.meta.env.VITE_API_URL || "";
const SESSION_FLAG = "ss_session";

const UNREACHABLE = { status: "FETCH_ERROR", error: "API unreachable" };

let csrfToken = null;
let csrfPromise = null;
/** Fetches the CSRF token once. Throws an RTK Query style error object if the API doesn't answer properly. */
async function ensureCsrf() {
  if (csrfToken) return csrfToken;
  csrfPromise ??= (async () => {
    const res = await fetch(`${API_ORIGIN}/api/v1/auth/csrf`, { credentials: "include" }).catch(() => null);
    const body = await res?.json().catch(() => null);
    if (!body) throw UNREACHABLE;
    if (!res.ok) throw { status: res.status, data: body };
    return (csrfToken = body.data.csrfToken);
  })().finally(() => (csrfPromise = null));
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

/** Swaps the refresh cookie for a new access cookie. Parallel callers share one request. Resolves to the HTTP status. */
function refreshSession() {
  refreshing ??= (async () => {
    const token = await ensureCsrf();
    const res = await fetch(`${API_ORIGIN}/api/v1/auth/refresh`, { method: "POST", credentials: "include", headers: { "X-CSRF-Token": token } });
    if (res.status === 401) session.clear();
    return res.status;
  })()
    .catch(() => 0)
    .finally(() => (refreshing = null));
  return refreshing;
}

/** Every API call goes through here: adds CSRF to writes and renews an expired access token once. */
async function baseQuery(args, api, extra) {
  const method = typeof args === "string" ? "GET" : args.method || "GET";
  try {
    if (method !== "GET") await ensureCsrf();
    let res = await raw(args, api, extra);

    if (res.error?.status === 403 && res.error.data?.error?.code === "CSRF_INVALID") {
      csrfToken = null;
      await ensureCsrf();
      res = await raw(args, api, extra);
    }

    if (res.error?.status === 401 && REFRESHABLE.has(res.error.data?.error?.code) && session.likely()) {
      const status = await refreshSession();
      if (status === 200) res = await raw(args, api, extra);
      else if (status === 401) api.dispatch(baseApi.util.invalidateTags(["Me"]));
    }
    return res;
  } catch (error) {
    if (error?.status) return { error };
    throw error;
  }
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
  // No JSON error body means a proxy answered (or nobody did), not our API.
  if (error.status === "FETCH_ERROR" || error.status === "PARSING_ERROR" || (error.status >= 500 && !error.data?.error)) {
    return `Can't reach the server. Check your connection.${import.meta.env.DEV ? " (Dev: is the back-end running on the port set in VITE_PROXY_TARGET?)" : ""}`;
  }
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
  const get = () => fetch(`${API_ORIGIN}/api/v1${path}`, { credentials: "include" });
  let res = await get();
  if (res.status === 401 && session.likely() && (await refreshSession()) === 200) res = await get();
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
