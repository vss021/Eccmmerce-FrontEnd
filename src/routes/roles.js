/**
 * Everything the front-end knows about roles lives here.
 * The API stores one role per user and enforces it on every request; these helpers only decide what to show.
 */
export const ROLES = { USER: "user", SELLER: "seller", ADMIN: "admin" };

/** Admins pass every role check (same rule as `authorize` in the API). */
export const hasRole = (user, role) => user?.role === ROLES.ADMIN || user?.role === role;

/** Where each role lands after signing in. */
export function homeFor(user) {
  if (user?.role === ROLES.ADMIN) return "/admin";
  if (user?.role === ROLES.SELLER) return "/seller";
  return "/";
}

/** Only same-site paths may be used as ?next (blocks //evil.com and javascript: values). */
export function safeNext(next, fallback = "/") {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

/** Page to open after sign-in: the page the visitor came from (?next), otherwise their role's home. */
export const afterSignIn = (user, next) => safeNext(next, homeFor(user));

/** "?next=..." for links between the auth pages, or "" when there is nothing to carry over. */
export function nextQuery(next) {
  const path = safeNext(next, "");
  return path ? `?next=${encodeURIComponent(path)}` : "";
}
