import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { Button, Field, Input } from "../../components/ui/index.jsx";
import { useConfigQuery, useLoginMutation } from "../../api/auth.js";
import { API_ORIGIN, errMsg, fieldErrors } from "../../api/base.js";
import { guestCartPayload, guestClear } from "../../features/guestCart.js";
import Seo from "../../lib/seo.jsx";
import { Alert, PasswordInput, emailRule } from "../../components/ui/fields.jsx";
import { afterSignIn, nextQuery } from "../../routes/roles.js";

const schema = z.object({
  email: emailRule,
  password: z.string().min(1, "Enter your password").max(200),
});

const GOOGLE_ERRORS = {
  google_disabled: "Google sign-in isn't available right now. Please use your email and password.",
  invalid_state: "Your Google sign-in session expired. Please try again.",
  token_exchange_failed: "We couldn't complete Google sign-in. Please try again.",
  profile_failed: "We couldn't read your Google profile. Please try again.",
  email_not_verified: "Your Google account email isn't verified. Verify it with Google or sign up with email.",
  account_suspended: "This account has been suspended. Contact support for help.",
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export default function SignIn() {
  const [params] = useSearchParams();
  const next = params.get("next");
  const qs = nextQuery(next);
  const oauthError = params.get("error");
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const guestItems = useSelector((s) => s.guestCart.items);
  const { data: config } = useConfigQuery();
  const [login] = useLoginMutation();
  const [formError, setFormError] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: params.get("email") || "", password: "" } });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setFormError(null);
    try {
      const user = await login({ email, password, ...(guestItems.length && { guestCart: guestCartPayload(guestItems) }) }).unwrap();
      if (guestItems.length) dispatch(guestClear());
      toast.success(`Welcome back${user?.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}!`);
      navigate(afterSignIn(user, next), { replace: true });
    } catch (err) {
      const code = err?.data?.error?.code;
      if (code === "EMAIL_NOT_VERIFIED") {
        toast.info(errMsg(err));
        navigate(`/verify-email${qs ? `${qs}&` : "?"}email=${encodeURIComponent(email)}`, { state: { sent: true } });
        return;
      }
      if (code === "ACCOUNT_LOCKED") {
        setFormError({ title: "Account temporarily locked", text: errMsg(err), reset: true });
        return;
      }
      if (code === "ACCOUNT_BANNED") {
        setFormError({ title: "Account suspended", text: "This account has been suspended. Please contact support if you think this is a mistake.", contact: true });
        return;
      }
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) {
        Object.entries(fe).forEach(([path, message]) => (path === "email" || path === "password") && setError(path, { type: "server", message }));
      }
      setFormError({ text: errMsg(err) });
    }
  });

  return (
    <div className="mx-auto flex max-w-7xl justify-center px-4 py-10 sm:py-16">
      <Seo title="Sign in" noindex />
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold text-gray-900">Sign in</h1>
          <p className="mt-1 text-sm text-gray-500">Welcome back! Sign in to track orders, checkout faster and see your wishlist.</p>

          {oauthError && (
            <Alert className="mt-5" title="Google sign-in failed">
              {GOOGLE_ERRORS[oauthError] || "Something went wrong with Google sign-in. Please try again."}
            </Alert>
          )}
          {formError && (
            <Alert className="mt-5" title={formError.title}>
              {formError.text}
              {formError.reset && (
                <>
                  {" "}
                  <Link to="/forgot-password" className="font-medium underline">
                    Reset your password
                  </Link>
                </>
              )}
              {formError.contact && (
                <>
                  {" "}
                  <Link to="/contact" className="font-medium underline">
                    Contact support
                  </Link>
                </>
              )}
            </Alert>
          )}

          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
            <Field label="Email address" error={errors.email?.message}>
              {(a) => <Input {...a} type="email" autoComplete="email" inputMode="email" autoFocus {...register("email")} />}
            </Field>
            <Field label="Password" error={errors.password?.message}>
              {(a) => <PasswordInput {...a} autoComplete="current-password" {...register("password")} />}
            </Field>
            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-sm font-medium text-green-700 hover:underline">
                Forgot password?
              </Link>
            </div>
            <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
              Sign in
            </Button>
          </form>

          {guestItems.length > 0 && (
            <p className="mt-3 text-center text-xs text-gray-500">
              The {guestItems.length} item{guestItems.length > 1 ? "s" : ""} in your cart will be saved to your account.
            </p>
          )}

          {config?.googleLogin && (
            <>
              <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wide text-gray-400">
                <span className="h-px flex-1 bg-gray-200" /> or <span className="h-px flex-1 bg-gray-200" />
              </div>
              <Button variant="outline" size="lg" className="w-full" href={`${API_ORIGIN}/api/v1/auth/google`}>
                <GoogleIcon /> Continue with Google
              </Button>
            </>
          )}
        </div>
        <p className="mt-6 text-center text-sm text-gray-600">
          New to ShopSphere?{" "}
          <Link to={`/sign-up${qs}`} className="font-semibold text-green-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
