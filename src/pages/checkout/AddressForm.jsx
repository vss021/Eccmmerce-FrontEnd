/** Address form shared by Checkout ("add new address") and Account > Addresses. */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { Button, Checkbox, Field, Input, Select } from "../../components/ui/index.jsx";
import { errMsg, fieldErrors } from "../../api/base.js";
import { cn } from "../../lib/format.js";

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

const optional = (max) => z.string().trim().max(max, `Must be at most ${max} characters`);

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the recipient's full name").max(100),
  phone: z.string().trim().regex(/^\+?[0-9 ]{10,15}$/, "Enter a valid 10-digit mobile number"),
  line1: z.string().trim().min(3, "Enter house no., building and street").max(200),
  line2: optional(200),
  landmark: optional(100),
  city: z.string().trim().min(2, "Enter the city").max(80),
  state: z.string().trim().min(2, "Choose a state"),
  postalCode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit pincode"),
  type: z.enum(["home", "work", "other"]),
  isDefault: z.boolean(),
});

const EMPTY = { fullName: "", phone: "", line1: "", line2: "", landmark: "", city: "", state: "", postalCode: "", type: "home", isDefault: false };

/** Address values in the shape the API expects (no empty optional strings, India as country). */
export function toAddressBody(values) {
  const body = { ...values, country: "India" };
  for (const k of ["line2", "landmark"]) if (!body[k]) delete body[k];
  return body;
}

/**
 * props:
 *  - initial: existing address (edit) or undefined (create)
 *  - onSubmit(values): async; throw the RTK error to have it mapped onto the fields
 *  - onCancel()
 *  - submitLabel
 */
export default function AddressForm({ initial, onSubmit, onCancel, submitLabel = "Save address", hideDefault }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: initial
      ? {
          ...EMPTY,
          ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, initial[k] ?? EMPTY[k]])),
        }
      : EMPTY,
  });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(toAddressBody(values));
    } catch (err) {
      const fe = fieldErrors(err);
      let mapped = false;
      for (const [path, message] of Object.entries(fe)) {
        if (path in EMPTY) {
          setError(path, { type: "server", message });
          mapped = true;
        }
      }
      toast.error(mapped ? "Please fix the highlighted fields" : errMsg(err));
    }
  });

  const e = (k) => errors[k]?.message;

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" required error={e("fullName")}>
          {(a) => <Input {...a} autoComplete="name" {...register("fullName")} />}
        </Field>
        <Field label="Mobile number" required error={e("phone")} hint="For delivery updates">
          {(a) => <Input {...a} type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" {...register("phone")} />}
        </Field>
      </div>
      <Field label="Flat, house no., building, street" required error={e("line1")}>
        {(a) => <Input {...a} autoComplete="address-line1" {...register("line1")} />}
      </Field>
      <Field label="Area, sector, village" error={e("line2")}>
        {(a) => <Input {...a} autoComplete="address-line2" {...register("line2")} />}
      </Field>
      <Field label="Landmark" error={e("landmark")}>
        {(a) => <Input {...a} placeholder="E.g. near Apollo hospital" {...register("landmark")} />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Pincode" required error={e("postalCode")}>
          {(a) => <Input {...a} inputMode="numeric" autoComplete="postal-code" maxLength={6} {...register("postalCode")} />}
        </Field>
        <Field label="Town / city" required error={e("city")}>
          {(a) => <Input {...a} autoComplete="address-level2" {...register("city")} />}
        </Field>
        <Field label="State" required error={e("state")}>
          {(a) => (
            <Select {...a} autoComplete="address-level1" {...register("state")}>
              <option value="">Choose…</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <fieldset>
        <legend className="mb-1 block text-sm font-medium text-gray-700">Address type</legend>
        <div className="flex flex-wrap gap-2">
          {["home", "work", "other"].map((t) => (
            <label key={t} className="cursor-pointer">
              <input type="radio" value={t} className="peer sr-only" {...register("type")} />
              <span className={cn("inline-flex rounded-full border px-3 py-1 text-sm capitalize text-gray-700", "peer-checked:border-green-600 peer-checked:bg-green-50 peer-checked:text-green-800 peer-focus-visible:ring-2 peer-focus-visible:ring-green-600/40")}>
                {t}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {!hideDefault && <Checkbox label="Make this my default address" {...register("isDefault")} />}
      <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** Multi-line, human readable address block. */
export function AddressLines({ address, className }) {
  if (!address) return null;
  return (
    <address className={cn("not-italic text-sm leading-relaxed text-gray-700", className)}>
      <span className="font-semibold text-gray-900">{address.fullName}</span>
      <br />
      {address.line1}
      {address.line2 && <>, {address.line2}</>}
      {address.landmark && (
        <>
          <br />
          Near {address.landmark}
        </>
      )}
      <br />
      {address.city}, {address.state} {address.postalCode}
      {address.phone && (
        <>
          <br />
          Phone: {address.phone}
        </>
      )}
    </address>
  );
}
