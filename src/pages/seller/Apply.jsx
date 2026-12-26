import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiCheckCircle, FiCreditCard, FiPercent, FiShield, FiTrendingUp, FiTruck, FiUsers, FiZap } from "react-icons/fi";
import { useMeQuery } from "../../api/auth.js";
import { useApplySellerMutation, useSellerProfileQuery } from "../../api/seller.js";
import { useAuth } from "../../features/hooks.js";
import Seo from "../../lib/seo.jsx";
import { applyServerErrors, SellerStatusNotice } from "../../components/layout/DashboardLayout.jsx";
import { Button, Card, ErrorState, Field, Input, Select, Skeleton, Textarea } from "../../components/ui/index.jsx";

// ---------------------------------------------------------------- shared with Settings.jsx
export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

export const RX = {
  phone: /^\+?[0-9 ]{10,15}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  pin: /^[1-9]\d{5}$/,
  gstin: /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
  pan: /^[A-Z]{5}\d{4}[A-Z]$/,
  account: /^\d{9,18}$/,
  ifsc: /^[A-Z]{4}0[A-Z0-9]{6}$/,
};

/** Optional text field: empty is fine, otherwise must match. */
export const optMatch = (rx, msg) => z.string().trim().refine((v) => !v || rx.test(v), msg);

export const pickupAddressSchema = z.object({
  line1: z.string().trim().min(3, "Enter the street address").max(200),
  line2: z.string().trim().max(200),
  city: z.string().trim().min(2, "Enter the city").max(80),
  state: z.string().trim().min(2, "Choose a state").max(80),
  postalCode: z.string().trim().regex(RX.pin, "Enter a valid 6-digit PIN code"),
});

/** Deep-trims strings and drops empty ones (optional API fields must be omitted, not ""). */
export function clean(v) {
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]).filter(([, x]) => x !== undefined));
  if (typeof v === "string") {
    const t = v.trim();
    return t === "" ? undefined : t;
  }
  return v;
}

/** Pickup address inputs for a react-hook-form form whose values contain `pickupAddress`. */
export function PickupAddressFields({ register, errors }) {
  const e = errors.pickupAddress || {};
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Address line 1" required error={e.line1?.message} className="sm:col-span-2">
        {(a) => <Input {...a} autoComplete="address-line1" placeholder="Shop / warehouse number, street" {...register("pickupAddress.line1")} />}
      </Field>
      <Field label="Address line 2" error={e.line2?.message} className="sm:col-span-2">
        {(a) => <Input {...a} autoComplete="address-line2" placeholder="Area, landmark (optional)" {...register("pickupAddress.line2")} />}
      </Field>
      <Field label="City" required error={e.city?.message}>
        {(a) => <Input {...a} autoComplete="address-level2" {...register("pickupAddress.city")} />}
      </Field>
      <Field label="State" required error={e.state?.message}>
        {(a) => (
          <Select {...a} autoComplete="address-level1" {...register("pickupAddress.state")}>
            <option value="">Select state</option>
            {INDIAN_STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="PIN code" required error={e.postalCode?.message}>
        {(a) => <Input {...a} inputMode="numeric" maxLength={6} autoComplete="postal-code" {...register("pickupAddress.postalCode")} />}
      </Field>
    </div>
  );
}

// ---------------------------------------------------------------- form
const applySchema = z.object({
  storeName: z.string().trim().min(3, "At least 3 characters").max(80, "Keep it under 80 characters"),
  description: z.string().trim().max(2000, "Keep it under 2000 characters"),
  supportEmail: optMatch(RX.email, "Enter a valid email"),
  supportPhone: optMatch(RX.phone, "Enter a 10–15 digit phone number"),
  gstin: z.string().trim().toUpperCase().refine((v) => !v || RX.gstin.test(v), "Invalid GSTIN (e.g. 08ABCDE1234F1Z5)"),
  pan: z.string().trim().toUpperCase().regex(RX.pan, "Invalid PAN (e.g. ABCDE1234F)"),
  bank: z.object({
    accountHolder: z.string().trim().min(2, "Enter the account holder's name").max(100),
    accountNumber: z.string().trim().regex(RX.account, "Account number must be 9–18 digits"),
    confirmAccountNumber: z.string().trim(),
    ifsc: z.string().trim().toUpperCase().regex(RX.ifsc, "Invalid IFSC (e.g. HDFC0001234)"),
    bankName: z.string().trim().max(100),
  }),
  pickupAddress: pickupAddressSchema,
}).refine((v) => v.bank.accountNumber === v.bank.confirmAccountNumber, { path: ["bank", "confirmAccountNumber"], message: "Account numbers don't match" });

const defaults = (p) => ({
  storeName: p?.storeName || "",
  description: p?.description || "",
  supportEmail: p?.supportEmail || "",
  supportPhone: p?.supportPhone || "",
  gstin: p?.gstin || "",
  pan: "",
  bank: { accountHolder: p?.bank?.accountHolder || "", accountNumber: "", confirmAccountNumber: "", ifsc: p?.bank?.ifsc || "", bankName: p?.bank?.bankName || "" },
  pickupAddress: {
    line1: p?.pickupAddress?.line1 || "",
    line2: p?.pickupAddress?.line2 || "",
    city: p?.pickupAddress?.city || "",
    state: p?.pickupAddress?.state || "",
    postalCode: p?.pickupAddress?.postalCode || "",
  },
});

function FormSection({ title, description, children }) {
  return (
    <fieldset className="space-y-4 border-t border-gray-100 pt-6 first:border-0 first:pt-0">
      <div>
        <legend className="text-base font-semibold text-gray-900">{title}</legend>
        {description && <p className="mt-0.5 text-sm text-gray-500">{description}</p>}
      </div>
      {children}
    </fieldset>
  );
}

function ApplicationForm({ profile }) {
  const [apply, { isLoading }] = useApplySellerMutation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(applySchema), defaultValues: defaults(profile), mode: "onTouched" });

  const onSubmit = handleSubmit(async (values) => {
    const { confirmAccountNumber: _c, ...bank } = values.bank;
    try {
      const res = await apply(clean({ ...values, bank })).unwrap();
      toast.success(res.message || "Application submitted");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FormSection title="Your store" description="This is how buyers will see you on ShopSphere.">
        <Field label="Store name" required error={errors.storeName?.message}>
          {(a) => <Input {...a} autoComplete="organization" placeholder="e.g. Ravi Traders" {...register("storeName")} />}
        </Field>
        <Field label="About your store" error={errors.description?.message} hint="What do you sell? What makes you different? (optional)">
          {(a) => <Textarea {...a} rows={3} {...register("description")} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Support email" error={errors.supportEmail?.message} hint="Shown to buyers for order queries">
            {(a) => <Input {...a} type="email" autoComplete="email" {...register("supportEmail")} />}
          </Field>
          <Field label="Support phone" error={errors.supportPhone?.message}>
            {(a) => <Input {...a} type="tel" autoComplete="tel" placeholder="+91 98765 43210" {...register("supportPhone")} />}
          </Field>
        </div>
      </FormSection>

      <FormSection title="Tax details" description="Your PAN is encrypted and only used for KYC. GSTIN is required if you sell GST-taxable goods.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="PAN" required error={errors.pan?.message}>
            {(a) => <Input {...a} className="uppercase" maxLength={10} autoComplete="off" placeholder="ABCDE1234F" {...register("pan")} />}
          </Field>
          <Field label="GSTIN" error={errors.gstin?.message} hint="Optional">
            {(a) => <Input {...a} className="uppercase" maxLength={15} autoComplete="off" placeholder="08ABCDE1234F1Z5" {...register("gstin")} />}
          </Field>
        </div>
      </FormSection>

      <FormSection title="Bank account for payouts" description="We transfer your earnings here. The account number is stored encrypted.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Account holder name" required error={errors.bank?.accountHolder?.message} className="sm:col-span-2">
            {(a) => <Input {...a} autoComplete="name" {...register("bank.accountHolder")} />}
          </Field>
          <Field label="Account number" required error={errors.bank?.accountNumber?.message}>
            {(a) => <Input {...a} inputMode="numeric" autoComplete="off" {...register("bank.accountNumber")} />}
          </Field>
          <Field label="Confirm account number" required error={errors.bank?.confirmAccountNumber?.message}>
            {(a) => <Input {...a} inputMode="numeric" autoComplete="off" onPaste={(e) => e.preventDefault()} {...register("bank.confirmAccountNumber")} />}
          </Field>
          <Field label="IFSC" required error={errors.bank?.ifsc?.message}>
            {(a) => <Input {...a} className="uppercase" maxLength={11} autoComplete="off" placeholder="HDFC0001234" {...register("bank.ifsc")} />}
          </Field>
          <Field label="Bank name" error={errors.bank?.bankName?.message} hint="Optional">
            {(a) => <Input {...a} {...register("bank.bankName")} />}
          </Field>
        </div>
      </FormSection>

      <FormSection title="Pickup address" description="Where our courier partners collect your shipments.">
        <PickupAddressFields register={register} errors={errors} />
      </FormSection>

      <div className="flex flex-col gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-gray-500">
          By applying you agree to our{" "}
          <Link to="/terms" className="underline hover:text-gray-800">
            seller terms
          </Link>{" "}
          and{" "}
          <Link to="/privacy" className="underline hover:text-gray-800">
            privacy policy
          </Link>
          .
        </p>
        <Button type="submit" size="lg" loading={isLoading} disabled={isLoading}>
          {profile ? "Re-submit application" : "Submit application"}
        </Button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- application panel (state machine)
function ApplicationPanel() {
  const { user, ready } = useAuth();
  const isAdmin = user?.role === "admin";
  const q = useSellerProfileQuery(undefined, { skip: !user || isAdmin });
  const { refetch: refetchMe } = useMeQuery(undefined, { skip: !user });
  const profile = q.data;
  const approved = profile?.kycStatus === "approved";
  const staleRole = approved && user?.role === "user";

  // Approval upgrades the role server-side; refresh /auth/me so /seller lets them in.
  useEffect(() => {
    if (staleRole) refetchMe();
  }, [staleRole, refetchMe]);

  if (!ready || (user && !isAdmin && q.isLoading))
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );

  if (!user)
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <FiUsers className="h-10 w-10 text-green-600" aria-hidden />
        <h3 className="text-lg font-semibold text-gray-900">Sign in to start your application</h3>
        <p className="max-w-md text-sm text-gray-500">Use your ShopSphere account — or create one in a minute. Your application is saved to your account.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button to="/sign-in?next=/sell">Sign in</Button>
          <Button variant="outline" to="/sign-up?next=/sell">
            Create an account
          </Button>
        </div>
      </div>
    );

  if (isAdmin)
    return (
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 text-sm text-gray-700">
        <p className="font-semibold text-gray-900">You're signed in as an administrator.</p>
        <p className="mt-1">Admin accounts can't apply as sellers. Review applications in the admin console instead.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" to="/admin/sellers">
            Review applications
          </Button>
          <Button size="sm" variant="outline" to="/seller">
            Open seller hub
          </Button>
        </div>
      </div>
    );

  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;

  if (approved)
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <FiCheckCircle className="h-10 w-10 text-green-600" aria-hidden />
        <h3 className="text-lg font-semibold text-gray-900">You're a ShopSphere seller</h3>
        <p className="max-w-md text-sm text-gray-500">
          “{profile.storeName}” is approved. Head to your seller hub to add products and manage orders.
        </p>
        <Button to="/seller" disabled={staleRole}>
          Go to seller hub
        </Button>
      </div>
    );

  if (profile?.kycStatus === "pending" || profile?.kycStatus === "suspended") return <SellerStatusNotice profile={profile} compact />;

  return (
    <div className="space-y-6">
      {profile?.kycStatus === "rejected" && (
        <div role="status" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-semibold">Your previous application wasn't approved.</p>
          {profile.kycNotes && (
            <p className="mt-1">
              <span className="font-medium">Notes from our team:</span> {profile.kycNotes}
            </p>
          )}
          <p className="mt-1">We've filled in your earlier details. Fix the issues above, re-enter your PAN and bank account number, and re-submit.</p>
        </div>
      )}
      <ApplicationForm key={profile?._id || "new"} profile={profile} />
    </div>
  );
}

// ---------------------------------------------------------------- page
const BENEFITS = [
  { icon: FiUsers, title: "Reach buyers across India", body: "Your products appear in search, deals and recommendations to shoppers in every PIN code we serve." },
  { icon: FiTruck, title: "Shipping made simple", body: "Pack the order, add the courier and tracking number — buyers get live status updates automatically." },
  { icon: FiCreditCard, title: "Reliable payouts", body: "Earnings move to your available balance once the return window closes and are paid straight to your bank." },
  { icon: FiZap, title: "Tools that save time", body: "Bulk CSV import, low-stock alerts, sales analytics and AI-assisted listings that you review before publishing." },
];

const STEPS = [
  { title: "Apply", body: "Tell us about your store and share PAN, bank and pickup details. Takes about 5 minutes." },
  { title: "Get verified", body: "Our team reviews your application, usually within 48 hours. We'll email you the decision." },
  { title: "List products", body: "Add products one by one or import a CSV. Listings go live after a quick quality review." },
  { title: "Sell & get paid", body: "Fulfil orders from your dashboard and receive payouts for delivered orders." },
];

export default function Apply() {
  return (
    <div className="bg-white">
      <Seo title="Sell on ShopSphere" description="Start selling to customers across India. Commission from 10%, no listing fees, fast payouts and simple tools." canonical="/sell" />

      <section className="bg-gradient-to-br from-green-50 via-white to-emerald-50">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-16">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-green-700">ShopSphere for sellers</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Grow your business with India's friendliest marketplace</h1>
            <p className="mt-4 max-w-xl text-base text-gray-600">
              Open your online store in minutes. No setup or listing fees — you only pay a commission when you make a sale.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" href="#apply">
                Start selling
              </Button>
              <Button size="lg" variant="outline" href="#how-it-works">
                How it works
              </Button>
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-3">
            {[
              ["10%", "commission from"],
              ["₹0", "listing & signup fees"],
              ["48 h", "typical approval time"],
              ["24×7", "seller dashboard"],
            ].map(([v, l]) => (
              <li key={l} className="rounded-xl border border-green-100 bg-white p-4 shadow-sm">
                <p className="text-2xl font-bold text-gray-900">{v}</p>
                <p className="text-sm text-gray-500">{l}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-labelledby="benefits-h">
        <h2 id="benefits-h" className="text-2xl font-bold text-gray-900">
          Why sell on ShopSphere
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map(({ icon: Icon, title, body }) => (
            <Card key={title}>
              <Icon className="h-6 w-6 text-green-600" aria-hidden />
              <h3 className="mt-3 font-semibold text-gray-900">{title}</h3>
              <p className="mt-1 text-sm text-gray-600">{body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-y border-gray-100 bg-gray-50" aria-labelledby="fees-h">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 id="fees-h" className="flex items-center gap-2 text-2xl font-bold text-gray-900">
              <FiPercent className="h-6 w-6 text-green-600" aria-hidden /> Simple, transparent fees
            </h2>
            <ul className="mt-5 space-y-3 text-sm text-gray-700">
              {[
                ["Commission from 10%", "A percentage of the selling price on each delivered item. Some categories have their own rate."],
                ["No listing or subscription fees", "List as many products as you like at no cost."],
                ["Returns", "If an item is returned and refunded, the sale and its commission are reversed."],
                ["GST", "Prices you set are GST-inclusive. Tax summaries are available for your filings."],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3">
                  <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-green-600" aria-hidden />
                  <span>
                    <span className="font-semibold text-gray-900">{t}.</span> {d}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div id="how-it-works" className="scroll-mt-24">
            <h2 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
              <FiTrendingUp className="h-6 w-6 text-green-600" aria-hidden /> How it works
            </h2>
            <ol className="mt-5 space-y-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-600 text-sm font-semibold text-white" aria-hidden>
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold text-gray-900">{s.title}</h3>
                    <p className="text-sm text-gray-600">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section id="apply" className="mx-auto max-w-3xl scroll-mt-24 px-4 py-12 sm:px-6" aria-labelledby="apply-h">
        <div className="mb-6 flex items-center gap-2">
          <FiShield className="h-6 w-6 text-green-600" aria-hidden />
          <h2 id="apply-h" className="text-2xl font-bold text-gray-900">
            Seller application
          </h2>
        </div>
        <Card className="sm:p-8">
          <ApplicationPanel />
        </Card>
      </section>
    </div>
  );
}
