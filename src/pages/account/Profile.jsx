import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import { Badge, Button, Card, Checkbox, Field, ImageInput, Input, PageHeader, PageLoader, Select } from "../../components/ui/index.jsx";
import { useUpdateProfileMutation } from "../../api/auth.js";
import { errMsg, fieldErrors } from "../../api/base.js";
import { useAuth } from "../../features/hooks.js";
import { date } from "../../lib/format.js";
import Seo from "../../lib/seo.jsx";

const today = () => new Date().toISOString().slice(0, 10);

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  phone: z
    .string()
    .trim()
    .refine((v) => !v || /^\+?[0-9 ]{10,15}$/.test(v), "Enter a valid 10-digit mobile number"),
  gender: z.enum(["", "male", "female", "other", "prefer_not_to_say"]),
  dateOfBirth: z
    .string()
    .refine((v) => !v || (v >= "1900-01-01" && v <= today()), "Enter a valid date of birth"),
  avatar: z.array(z.object({ url: z.string(), publicId: z.string().optional() })).max(1),
  marketingOptIn: z.boolean(),
  preferredLanguage: z.enum(["en", "hi"]),
});

const toForm = (u) => ({
  fullName: u?.fullName || "",
  phone: u?.phone || "",
  gender: u?.gender || "",
  dateOfBirth: u?.dateOfBirth ? String(u.dateOfBirth).slice(0, 10) : "",
  avatar: u?.avatar?.url ? [{ url: u.avatar.url, ...(u.avatar.publicId && { publicId: u.avatar.publicId }) }] : [],
  marketingOptIn: Boolean(u?.marketingOptIn),
  preferredLanguage: u?.preferredLanguage || "en",
});

const FIELDS = ["fullName", "phone", "gender", "dateOfBirth", "avatar", "marketingOptIn", "preferredLanguage"];

export default function Profile() {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const [update] = useUpdateProfileMutation();
  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({ resolver: zodResolver(schema), defaultValues: toForm(user) });

  useEffect(() => {
    if (user) reset(toForm(user));
  }, [user, reset]);

  const onSubmit = handleSubmit(async (v) => {
    const body = {
      fullName: v.fullName,
      ...(v.phone && { phone: v.phone }),
      ...(v.gender && { gender: v.gender }),
      ...(v.dateOfBirth && { dateOfBirth: v.dateOfBirth }),
      avatar: v.avatar[0] ? { url: v.avatar[0].url, ...(v.avatar[0].publicId && { publicId: v.avatar[0].publicId }) } : null,
      marketingOptIn: v.marketingOptIn,
      preferredLanguage: v.preferredLanguage,
    };
    try {
      const updated = await update(body).unwrap();
      if (v.preferredLanguage !== i18n.language) i18n.changeLanguage(v.preferredLanguage);
      reset(toForm(updated));
      toast.success("Profile updated");
    } catch (err) {
      const fe = Object.entries(fieldErrors(err)).filter(([p]) => FIELDS.includes(p.split(".")[0]));
      fe.forEach(([p, message]) => setError(p.split(".")[0], { type: "server", message }));
      toast.error(fe.length ? "Please fix the highlighted fields" : errMsg(err));
    }
  });

  if (!user) return <PageLoader />;

  return (
    <div>
      <Seo title="My profile" noindex />
      <PageHeader title="Profile" description="Manage your personal details and preferences." />

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Card>
          <h2 className="mb-4 text-base font-semibold text-gray-900">Profile photo</h2>
          <Controller control={control} name="avatar" render={({ field }) => <ImageInput folder="avatars" max={1} value={field.value} onChange={field.onChange} />} />
          {errors.avatar && <p className="mt-1 text-xs text-red-600" role="alert">{errors.avatar.message}</p>}
        </Card>

        <Card>
          <h2 className="mb-4 text-base font-semibold text-gray-900">Personal information</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" required error={errors.fullName?.message}>
              {(a) => <Input {...a} autoComplete="name" {...register("fullName")} />}
            </Field>
            <Field label="Email address" hint="Contact support to change your email">
              {(a) => (
                <div className="relative">
                  <Input {...a} value={user.email} readOnly disabled />
                  {user.emailVerified && (
                    <Badge tone="green" className="absolute right-2 top-1/2 -translate-y-1/2">
                      Verified
                    </Badge>
                  )}
                </div>
              )}
            </Field>
            <Field label="Mobile number" error={errors.phone?.message}>
              {(a) => <Input {...a} type="tel" inputMode="tel" autoComplete="tel" {...register("phone")} />}
            </Field>
            <Field label="Gender" error={errors.gender?.message}>
              {(a) => (
                <Select {...a} {...register("gender")}>
                  <option value="">Select</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </Select>
              )}
            </Field>
            <Field label="Date of birth" error={errors.dateOfBirth?.message}>
              {(a) => <Input {...a} type="date" min="1900-01-01" max={today()} autoComplete="bday" {...register("dateOfBirth")} />}
            </Field>
            <Field label="Language" error={errors.preferredLanguage?.message}>
              {(a) => (
                <Select {...a} {...register("preferredLanguage")}>
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </Select>
              )}
            </Field>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-base font-semibold text-gray-900">Communication</h2>
          <Checkbox label="Email me about offers, sales and new arrivals" {...register("marketingOptIn")} />
          <p className="mt-1 pl-6 text-xs text-gray-500">Order and account emails are always sent.</p>
        </Card>

        <div className="flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-xs text-gray-500">Member since {date(user.createdAt)}</p>
          <div className="flex gap-2">
            <Button variant="outline" disabled={!isDirty || isSubmitting} onClick={() => reset(toForm(user))}>
              Discard
            </Button>
            <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
              Save changes
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
