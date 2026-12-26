import { Navigate, Outlet, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "../features/hooks.js";
import { PageLoader } from "../components/ui/index.jsx";
import { afterSignIn, hasRole, nextQuery } from "./roles.js";

/** Must be signed in. Guests go to /sign-in?next=<current page>. */
export function RequireAuth({ children }) {
  const { user, ready } = useAuth();
  const { pathname, search } = useLocation();
  if (!ready) return <PageLoader />;
  if (!user) return <Navigate to={`/sign-in${nextQuery(pathname + search)}`} replace />;
  return children ?? <Outlet />;
}

/** Must be signed in with this role (admins always pass). Others go to /forbidden. */
export function RequireRole({ role, children }) {
  const { user } = useAuth();
  return <RequireAuth>{hasRole(user, role) ? children : <Navigate to="/forbidden" replace />}</RequireAuth>;
}

/** Sign-in / sign-up pages: people who are already signed in are sent on. */
export function GuestOnly({ children }) {
  const { user, ready } = useAuth();
  const [params] = useSearchParams();
  if (!ready) return <PageLoader />;
  if (user) return <Navigate to={afterSignIn(user, params.get("next"))} replace />;
  return children ?? <Outlet />;
}
