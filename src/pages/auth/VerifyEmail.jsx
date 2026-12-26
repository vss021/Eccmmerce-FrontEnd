import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiMail } from "react-icons/fi";
import { Button, Field, Input } from "../../components/ui/index.jsx";
import { useSendOtpMutation, useVerifyOtpMutation } from "../../api/auth.js";
import { errMsg, fieldErrors } from "../../api/base.js";
import { guestCartPayload, guestClear } from "../../features/guestCart.js";
import Seo from "../../lib/seo.jsx";
import { Alert, emailRule } from "../../components/ui/fields.jsx";
import { afterSignIn, nextQuery } from "../../routes/roles.js";

const COOLDOWN = 60;

const schema = z.object({
  email: emailRule,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code from your email"),
});

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const location = useLocation();
  const next = params.get("next");
  const initialEmail = params.get("email") || "";
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const guestItems = useSelector((s) => s.guestCart.items);
  const [verify] = useVerifyOtpMutation();
  const [resend, { isLoading: resending }] = useSendOtpMutation();
  const [cooldown, setCooldown] = useState(location.state?.sent ? COOLDOWN : 0);
  const [notice, setNotice] = useState(null); // { tone, text }

  const {
    register,
    handleSubmit,
    setError,
    getValues,
    trigger,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: initialEmail, code: "" } });

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const onSubmit = handleSubmit(async ({ email, code }) => {
    setNotice(null);
    try {
      const user = await verify({ email, code, ...(guestItems.length && { guestCart: guestCartPayload(guestItems) }) }).unwrap();
      if (guestItems.length) dispatch(guestClear());
      toast.success("Email verified. Welcome to ShopSphere!");
      navigate(afterSignIn(user, next), { replace: true });
    } catch (err) {
      const c = err?.data?.error?.code;
      if (c === "OTP_EXPIRED" || c === "OTP_LOCKED") {
        setValue("code", "");
        setNotice({ tone: "amber", text: `${errMsg(err)} Use “Resend code” below.` });
        return;
      }
      if (c === "ACCOUNT_BANNED") {
        setNotice({ tone: "red", text: errMsg(err) });
        return;
      }
      const fe = fieldErrors(err);
      if (fe.email) setError("email", { type: "server", message: fe.email });
      setError("code", { type: "server", message: fe.code || errMsg(err) });
    }
  });

  const onResend = async () => {
    if (cooldown > 0 || resending) return;
    if (!(await trigger("email"))) return;
    try {
      const r = await resend({ email: getValues("email") }).unwrap();
      setCooldown(COOLDOWN);
      setValue("code", "");
      setNotice({ tone: "green", text: r?.message || "If the account is awaiting verification, a new code was sent." });
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const codeField = register("code");

  return (
    <div className="mx-auto flex max-w-7xl justify-center px-4 py-10 sm:py-16">
      <Seo title="Verify your email" noindex />
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
          <FiMail className="h-6 w-6" aria-hidden />
        </div>
        <h1 className="mt-4 text-center text-2xl font-bold text-gray-900">Verify your email</h1>
        <p className="mt-1 text-center text-sm text-gray-500">
          {initialEmail ? (
            <>
              Enter the 6-digit code we sent to <strong className="text-gray-800">{initialEmail}</strong>. It expires in 10 minutes.
            </>
          ) : (
            "Enter your email and the 6-digit code we sent you."
          )}
        </p>

        {notice && (
          <Alert tone={notice.tone} className="mt-5">
            {notice.text}
          </Alert>
        )}

        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          {initialEmail ? (
            <input type="hidden" {...register("email")} />
          ) : (
            <Field label="Email address" error={errors.email?.message}>
              {(a) => <Input {...a} type="email" autoComplete="email" {...register("email")} />}
            </Field>
          )}
          {initialEmail && errors.email && <Alert>{errors.email.message}</Alert>}
          <Field label="Verification code" error={errors.code?.message}>
            {(a) => (
              <Input
                {...a}
                {...codeField}
                onChange={(e) => {
                  e.target.value = e.target.value.replace(/\D/g, "").slice(0, 6);
                  codeField.onChange(e);
                }}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                autoFocus={Boolean(initialEmail)}
                placeholder="••••••"
                className="h-12 text-center font-mono text-2xl tracking-[0.5em]"
              />
            )}
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            Verify & continue
          </Button>
        </form>

        <div className="mt-5 text-center text-sm text-gray-600">
          Didn&apos;t get the code? Check your spam folder or{" "}
          {cooldown > 0 ? (
            <span className="text-gray-500" aria-live="polite">
              resend in {cooldown}s
            </span>
          ) : (
            <button type="button" onClick={onResend} disabled={resending} className="font-semibold text-green-700 hover:underline disabled:opacity-50">
              {resending ? "Sending…" : "Resend code"}
            </button>
          )}
        </div>
        <p className="mt-4 text-center text-sm">
          <Link to={`/sign-in${nextQuery(next)}`} className="text-gray-500 hover:text-gray-800">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
