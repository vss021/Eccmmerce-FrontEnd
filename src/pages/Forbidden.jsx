import { useLocation } from "react-router-dom";
import { FiLock, FiHome, FiLogIn } from "react-icons/fi";
import { useAuth } from "../features/hooks.js";
import { Button } from "../components/ui/index.jsx";
import Seo from "../lib/seo.jsx";

export default function Forbidden() {
  const { user } = useAuth();
  const location = useLocation();
  const from = location.state?.from?.pathname || new URLSearchParams(location.search).get("from") || "";

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center">
      <Seo title="Access denied" noindex />
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <FiLock className="h-8 w-8" aria-hidden />
      </span>
      <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-amber-700">Error 403</p>
      <h1 className="mt-1 text-2xl font-bold text-gray-900">You don't have access to this page</h1>
      <p className="mt-2 text-sm text-gray-600">
        {user
          ? `You're signed in as ${user.email || "a customer"}, but this area needs a different account type. If you think this is a mistake, contact support.`
          : "Please sign in with an account that has permission to view this page."}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button to="/"><FiHome aria-hidden /> Go to home</Button>
        {user ? (
          <Button to="/contact" variant="outline">Contact support</Button>
        ) : (
          <Button to={`/sign-in${from ? `?next=${encodeURIComponent(from)}` : ""}`} variant="outline"><FiLogIn aria-hidden /> Sign in</Button>
        )}
      </div>
    </div>
  );
}
