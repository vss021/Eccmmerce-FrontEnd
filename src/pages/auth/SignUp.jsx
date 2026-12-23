import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { Button, Checkbox, Field, Input } from "../../components/ui/index.jsx";
import { useSignupMutation } from "../../api/auth.js";
import { errMsg, fieldErrors } from "../../api/base.js";
import Seo from "../../lib/seo.jsx";
import { Alert, PasswordInput, PasswordStrength, emailRule, passwordRule, safeNext } from "../checkout/fields.jsx";
import { useState } from "react";

const schema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name").max(100, "Name is too long"),
    email: emailRule,
    phone: z.string().trim().regex(/^\+?[0-9 ]{10,15}$/, "Enter a valid 10-digit mobile number"),
    password: passwordRule,
    confirmPassword: z.string().min(1, "Confirm your password"),
    marketingOptIn: z.boolean(),
    terms: z.boolean().refine((v) => v, "Please accept the Terms of Use and Privacy Policy"),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords don't match" });

const FIELDS = ["fullName", "email", "phone", "password"];

export default function SignUp() {
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const navigate = useNavigate();
  const [signup] = useSignupMutation();
  const [formError, setFormError] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { fullName: "", email: "", phone: "", password: "", confirmPassword: "", marketingOptIn: false, terms: false },
  });
  const password = useWatch({ control, name: "password" });

  const onSubmit = handleSubmit(async ({ fullName, email, phone, password, marketingOptIn }) => {
    setFormError(null);
    try {
      const r = await signup({ fullName, email, phone, password, marketingOptIn }).unwrap();
      toast.success(r?.message || "We sent a 6-digit code to your email");
      navigate(`/verify-email?email=${encodeURIComponent(email)}${next !== "/" ? `&next=${encodeURIComponent(next)}` : ""}`, { state: { sent: true } });
    } catch (err) {
      const code = err?.data?.error?.code;
      if (code === "EMAIL_TAKEN") {
        setError("email", { type: "server", message: errMsg(err) });
        setFormError({ taken: true, email });
        return;
      }
      const fe = fieldErrors(err);
      const mapped = Object.entries(fe).filter(([p]) => FIELDS.includes(p));
      mapped.forEach(([p, message]) => setError(p, { type: "server", message }));
      if (!mapped.length) setFormError({ text: errMsg(err) });
    }
  });

  const qs = next !== "/" ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <div className="mx-auto flex max-w-7xl justify-center px-4 py-10 sm:py-16">
      <Seo title="Create account" noindex />
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold text-gray-900">Create your account</h1>
          <p className="mt-1 text-sm text-gray-500">Shop from thousands of sellers across India with fast delivery and easy returns.</p>

          {formError?.taken && (
            <Alert className="mt-5" tone="amber" title="You already have an account">
              <Link to={`/sign-in?email=${encodeURIComponent(formError.email)}${next !== "/" ? `&next=${encodeURIComponent(next)}` : ""}`} className="font-medium underline">
                Sign in instead
              </Link>{" "}
              or{" "}
              <Link to="/forgot-password" className="font-medium underline">
                reset your password
              </Link>
              .
            </Alert>
          )}
          {formError?.text && <Alert className="mt-5">{formError.text}</Alert>}

          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
            <Field label="Full name" required error={errors.fullName?.message}>
              {(a) => <Input {...a} autoComplete="name" autoFocus {...register("fullName")} />}
            </Field>
            <Field label="Email address" required error={errors.email?.message} hint="We'll send a verification code here">
              {(a) => <Input {...a} type="email" inputMode="email" autoComplete="email" {...register("email")} />}
            </Field>
            <Field label="Mobile number" required error={errors.phone?.message}>
              {(a) => <Input {...a} type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" {...register("phone")} />}
            </Field>
            <Field label="Password" required error={errors.password?.message} hint="At least 8 characters with a letter and a number">
              {(a) => <PasswordInput {...a} autoComplete="new-password" {...register("password")} />}
            </Field>
            <PasswordStrength value={password} />
            <Field label="Confirm password" required error={errors.confirmPassword?.message}>
              {(a) => <PasswordInput {...a} autoComplete="new-password" {...register("confirmPassword")} />}
            </Field>
            <div className="space-y-2 pt-1">
              <Checkbox label="Send me offers, deals and new arrivals by email" {...register("marketingOptIn")} />
              <div>
                <label className="inline-flex cursor-pointer items-start gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-green-600"
                    aria-invalid={Boolean(errors.terms) || undefined}
                    aria-describedby={errors.terms ? "terms-err" : undefined}
                    {...register("terms")}
                  />
                  <span>
                    I agree to the{" "}
                    <Link to="/terms" target="_blank" className="font-medium text-green-700 underline">
                      Terms of Use
                    </Link>{" "}
                    and{" "}
                    <Link to="/privacy" target="_blank" className="font-medium text-green-700 underline">
                      Privacy Policy
                    </Link>
                  </span>
                </label>
                {errors.terms && (
                  <p id="terms-err" role="alert" className="mt-1 text-xs text-red-600">
                    {errors.terms.message}
                  </p>
                )}
              </div>
            </div>
            <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
              Create account
            </Button>
          </form>
        </div>
        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{" "}
          <Link to={`/sign-in${qs}`} className="font-semibold text-green-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
