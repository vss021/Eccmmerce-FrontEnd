import { Link } from "react-router-dom";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiExternalLink, FiLock } from "react-icons/fi";
import { useSellerProfileQuery, useUpdateSellerProfileMutation } from "../../api/seller.js";
import { applyServerErrors, DetailList } from "../../components/layout/DashboardLayout.jsx";
import { Badge, Button, Card, ErrorState, Field, ImageInput, Input, PageHeader, PageLoader, StatusBadge, Textarea } from "../../components/ui/index.jsx";
import { date } from "../../lib/format.js";
import { clean, optMatch, PickupAddressFields, pickupAddressSchema, RX } from "./Apply.jsx";

const schema = z.object({
  storeName: z.string().trim().min(3, "At least 3 characters").max(80, "Keep it under 80 characters"),
  description: z.string().trim().max(2000, "Keep it under 2000 characters"),
  logo: z.array(z.object({ url: z.string().url().max(1000) }).passthrough()).max(1),
  banner: z.array(z.object({ url: z.string().url().max(1000) }).passthrough()).max(1),
  supportEmail: optMatch(RX.email, "Enter a valid email"),
  supportPhone: optMatch(RX.phone, "Enter a 10–15 digit phone number"),
  pickupAddress: pickupAddressSchema,
});

const toForm = (p) => ({
  storeName: p.storeName || "",
  description: p.description || "",
  logo: p.logo ? [{ url: p.logo }] : [],
  banner: p.banner ? [{ url: p.banner }] : [],
  supportEmail: p.supportEmail || "",
  supportPhone: p.supportPhone || "",
  pickupAddress: {
    line1: p.pickupAddress?.line1 || "",
    line2: p.pickupAddress?.line2 || "",
    city: p.pickupAddress?.city || "",
    state: p.pickupAddress?.state || "",
    postalCode: p.pickupAddress?.postalCode || "",
  },
});

function SettingsForm({ profile }) {
  const [save, { isLoading }] = useUpdateSellerProfileMutation();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm({ resolver: zodResolver(schema), defaultValues: toForm(profile), mode: "onTouched" });

  const onSubmit = handleSubmit(async (v) => {
    const body = clean({
      storeName: v.storeName,
      supportEmail: v.supportEmail,
      supportPhone: v.supportPhone,
      logo: v.logo[0]?.url,
      banner: v.banner[0]?.url,
      pickupAddress: v.pickupAddress,
    });
    // description may be cleared on purpose ("" is valid for the API)
    body.description = v.description.trim();
    try {
      const res = await save(body).unwrap();
      reset(toForm(res.data));
      toast.success(res.message || "Store details saved");
    } catch (err) {
      applyServerErrors(err, setError, { rename: { logo: "logo", banner: "banner" } });
    }
  });

  const imageField = (name, label, hint) => (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className="space-y-1">
          <p className="text-sm font-medium text-gray-700">{label}</p>
          <ImageInput value={field.value} onChange={(v) => field.onChange(v.slice(0, 1).map(({ url }) => ({ url })))} folder="stores" max={1} />
          {fieldState.error ? (
            <p role="alert" className="text-xs text-red-600">
              {fieldState.error.message || "Check the image URL"}
            </p>
          ) : (
            <p className="text-xs text-gray-500">{hint}</p>
          )}
        </div>
      )}
    />
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Card>
        <h2 className="mb-4 text-base font-semibold text-gray-900">Store profile</h2>
        <div className="space-y-4">
          <Field label="Store name" required error={errors.storeName?.message}>
            {(a) => <Input {...a} {...register("storeName")} />}
          </Field>
          <Field label="About your store" error={errors.description?.message} hint="Shown on your store page">
            {(a) => <Textarea {...a} rows={4} {...register("description")} />}
          </Field>
          <div className="grid gap-6 sm:grid-cols-2">
            {imageField("logo", "Logo", "Square image, at least 200×200 px")}
            {imageField("banner", "Banner", "Wide image, about 1600×400 px")}
          </div>
          <p className="text-xs text-gray-500">To replace the logo or banner, remove it and add a new one. Removing without a replacement keeps the current image.</p>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-semibold text-gray-900">Customer support</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Support email" error={errors.supportEmail?.message}>
            {(a) => <Input {...a} type="email" autoComplete="email" {...register("supportEmail")} />}
          </Field>
          <Field label="Support phone" error={errors.supportPhone?.message}>
            {(a) => <Input {...a} type="tel" autoComplete="tel" {...register("supportPhone")} />}
          </Field>
        </div>
      </Card>

      <Card>
        <h2 className="mb-1 text-base font-semibold text-gray-900">Pickup address</h2>
        <p className="mb-4 text-sm text-gray-500">Where couriers collect your shipments.</p>
        <PickupAddressFields register={register} errors={errors} />
      </Card>

      <div className="flex items-center justify-end gap-2">
        {isDirty && (
          <Button variant="ghost" onClick={() => reset()} disabled={isLoading}>
            Discard changes
          </Button>
        )}
        <Button type="submit" loading={isLoading} disabled={isLoading || !isDirty}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

function AccountPanel({ profile }) {
  const bank = profile.bank || {};
  return (
    <Card className="h-fit">
      <div className="mb-4 flex items-center gap-2">
        <FiLock className="h-4 w-4 text-gray-400" aria-hidden />
        <h2 className="text-base font-semibold text-gray-900">KYC & payouts</h2>
      </div>
      <DetailList
        className="sm:grid-cols-1"
        items={[
          ["KYC status", <StatusBadge key="s" status={profile.kycStatus} />],
          profile.approvedAt && ["Approved on", date(profile.approvedAt)],
          ["GSTIN", profile.gstin || "Not provided"],
          ["Account holder", bank.accountHolder || "—"],
          ["Bank", bank.bankName || "—"],
          ["IFSC", bank.ifsc || "—"],
          ["Account number", bank.accountLast4 ? `•••• ${bank.accountLast4}` : "—"],
          ["Commission rate", profile.commissionRate != null ? `${profile.commissionRate}% of selling price` : "Platform default (10%), or the category's rate"],
          ["Product approval", profile.autoApproveProducts ? <Badge key="a" tone="green">Auto-approved</Badge> : "Reviewed by our team"],
          ["Store rating", profile.rating?.count ? `${profile.rating.avg.toFixed(1)} ★ from ${profile.rating.count} reviews` : "No ratings yet"],
        ]}
      />
      {profile.slug && (
        <Link to={`/store/${profile.slug}`} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-green-700 hover:underline">
          /store/{profile.slug} <FiExternalLink className="h-3.5 w-3.5" aria-hidden />
        </Link>
      )}
      <p className="mt-4 rounded-lg bg-gray-50 p-3 text-xs text-gray-600">
        To change your GSTIN, PAN or bank account, contact{" "}
        <Link to="/contact" className="underline">
          seller support
        </Link>{" "}
        — these details are verified before payouts.
      </p>
    </Card>
  );
}

export default function Settings() {
  const { data: profile, isLoading, isError, error, refetch } = useSellerProfileQuery();
  return (
    <div>
      <PageHeader title="Store settings" description="Update how your store appears to buyers and where we pick up orders." />
      {isLoading ? (
        <PageLoader />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !profile ? (
        <ErrorState error={{ data: { error: { message: "You don't have a seller profile. Apply to sell first." } } }} title="No store found" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SettingsForm key={profile._id} profile={profile} />
          </div>
          <AccountPanel profile={profile} />
        </div>
      )}
    </div>
  );
}
