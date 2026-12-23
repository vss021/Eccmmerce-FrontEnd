import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../features/hooks.js";
import { PageLoader } from "../components/ui/index.jsx";

/** Redirects guests to /sign-in?next=<current path>. */
export function RequireAuth({ children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <PageLoader />;
  if (!user) return <Navigate to={`/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return children ?? <Outlet />;
}

/** Requires one of the roles (admins always pass). */
export function RequireRole({ roles, children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <PageLoader />;
  if (!user) return <Navigate to={`/sign-in?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (user.role !== "admin" && !roles.includes(user.role)) return <Navigate to="/forbidden" replace />;
  return children ?? <Outlet />;
}

/** Only same-origin relative paths are allowed as post-login redirects (prevents open redirects). */
export const safeNext = (next) => (typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/");

/** For sign-in / sign-up pages: bounce signed-in users to ?next or home. */
export function GuestOnly({ children }) {
  const { user, ready } = useAuth();
  const params = new URLSearchParams(useLocation().search);
  if (!ready) return <PageLoader />;
  if (user) return <Navigate to={safeNext(params.get("next"))} replace />;
  return children ?? <Outlet />;
}
