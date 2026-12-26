import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiKey } from "react-icons/fi";
import { Button, Field } from "../../components/ui/index.jsx";
import { useResetPasswordMutation } from "../../api/auth.js";
import { errMsg, fieldErrors } from "../../api/base.js";
import Seo from "../../lib/seo.jsx";
import { Alert, PasswordInput, PasswordStrength, passwordRule } from "../../components/ui/fields.jsx";

const schema = z
  .object({ password: passwordRule, confirmPassword: z.string().min(1, "Confirm your new password") })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords don't match" });

export default function ResetPassword() {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const [reset] = useResetPasswordMutation();
  const [invalid, setInvalid] = useState(token.length < 20 ? "This reset link is invalid or incomplete." : null);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { password: "", confirmPassword: "" } });
  const password = useWatch({ control, name: "password" });

  const onSubmit = handleSubmit(async ({ password }) => {
    try {
      const r = await reset({ token, password }).unwrap();
      toast.success(r?.message || "Password updated. Please sign in.");
      navigate("/sign-in", { replace: true });
    } catch (err) {
      const code = err?.data?.error?.code;
      const fe = fieldErrors(err);
      if (code === "RESET_TOKEN_INVALID" || fe.token) return setInvalid(errMsg(err));
      if (fe.password) return setError("password", { type: "server", message: fe.password });
      toast.error(errMsg(err));
    }
  });

  return (
    <div className="mx-auto flex max-w-7xl justify-center px-4 py-10 sm:py-16">
      <Seo title="Reset password" noindex />
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
          <FiKey className="h-6 w-6" aria-hidden />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-gray-900">Set a new password</h1>
        <p className="mt-1 text-sm text-gray-500">For your security, you&apos;ll be signed out of all devices after the change.</p>

        {invalid ? (
          <div className="mt-6 space-y-4">
            <Alert title="Link expired">{invalid}</Alert>
            <Button to="/forgot-password" size="lg" className="w-full">
              Request a new link
            </Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
            <Field label="New password" error={errors.password?.message} hint="At least 8 characters with a letter and a number">
              {(a) => <PasswordInput {...a} autoComplete="new-password" autoFocus {...register("password")} />}
            </Field>
            <PasswordStrength value={password} />
            <Field label="Confirm new password" error={errors.confirmPassword?.message}>
              {(a) => <PasswordInput {...a} autoComplete="new-password" {...register("confirmPassword")} />}
            </Field>
            <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
              Update password
            </Button>
          </form>
        )}
        <p className="mt-5 text-center text-sm">
          <Link to="/sign-in" className="text-gray-500 hover:text-gray-800">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
