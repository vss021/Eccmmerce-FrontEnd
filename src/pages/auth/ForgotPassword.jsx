import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiCheckCircle, FiLock } from "react-icons/fi";
import { Button, Field, Input } from "../../components/ui/index.jsx";
import { useForgotPasswordMutation } from "../../api/auth.js";
import { errMsg, fieldErrors } from "../../api/base.js";
import Seo from "../../lib/seo.jsx";
import { emailRule } from "../../components/ui/fields.jsx";

const schema = z.object({ email: emailRule });
const GENERIC = "If an account exists for that email, a reset link is on its way. The link is valid for 30 minutes.";

export default function ForgotPassword() {
  const [forgot] = useForgotPasswordMutation();
  const [sentTo, setSentTo] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  const onSubmit = handleSubmit(async ({ email }) => {
    try {
      await forgot({ email }).unwrap();
      setSentTo(email);
    } catch (err) {
      const fe = fieldErrors(err);
      if (fe.email) return setError("email", { type: "server", message: fe.email });
      // Rate limiting and network problems are worth telling the user; everything else stays generic.
      if (err?.status === 429 || err?.status === "FETCH_ERROR") return toast.error(errMsg(err));
      setSentTo(email);
    }
  });

  return (
    <div className="mx-auto flex max-w-7xl justify-center px-4 py-10 sm:py-16">
      <Seo title="Forgot password" noindex />
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        {sentTo ? (
          <div className="text-center" role="status">
            <FiCheckCircle className="mx-auto h-12 w-12 text-green-600" aria-hidden />
            <h1 className="mt-4 text-2xl font-bold text-gray-900">Check your inbox</h1>
            <p className="mt-2 text-sm text-gray-600">{GENERIC}</p>
            <p className="mt-1 text-sm text-gray-500">
              Sent to <strong className="text-gray-800">{sentTo}</strong>
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Button to="/sign-in" size="lg">
                Back to sign in
              </Button>
              <Button variant="ghost" onClick={() => setSentTo(null)}>
                Use a different email
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
              <FiLock className="h-6 w-6" aria-hidden />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-gray-900">Forgot your password?</h1>
            <p className="mt-1 text-sm text-gray-500">Enter the email you use for ShopSphere and we&apos;ll send you a link to reset it.</p>
            <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
              <Field label="Email address" error={errors.email?.message}>
                {(a) => <Input {...a} type="email" inputMode="email" autoComplete="email" autoFocus {...register("email")} />}
              </Field>
              <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
                Send reset link
              </Button>
            </form>
            <p className="mt-5 text-center text-sm text-gray-600">
              Remembered it?{" "}
              <Link to="/sign-in" className="font-semibold text-green-700 hover:underline">
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
