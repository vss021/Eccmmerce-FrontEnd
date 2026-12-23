/** Pieces shared by Cart and Checkout: price breakdown, coupon box, free-shipping meter. */
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiTag, FiTruck, FiX } from "react-icons/fi";
import { Button, Input } from "../../components/ui/index.jsx";
import { useApplyCouponMutation, useRemoveCouponMutation } from "../../api/shop.js";
import { errMsg } from "../../api/base.js";
import { cn, money } from "../../lib/format.js";

function Row({ label, value, tone, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <dt className="text-gray-600">{label}</dt>
      <dd className={cn("text-right font-medium", tone === "green" ? "text-green-700" : "text-gray-900")}>{children ?? value}</dd>
    </div>
  );
}

/**
 * pricing: { subtotal, mrpTotal, discount, shipping, codFee, tax, total }
 * Optional: couponCode, walletUsed, payable, itemCount
 */
export function PriceSummary({ pricing, couponCode, walletUsed = 0, payable, itemCount, totalLabel = "Total amount", className }) {
  if (!pricing) return null;
  const mrpSavings = Math.max(0, (pricing.mrpTotal || pricing.subtotal) - pricing.subtotal);
  const savings = mrpSavings + (pricing.discount || 0);
  return (
    <div className={className}>
      <dl className="text-sm">
        <Row label={`Price${itemCount ? ` (${itemCount} item${itemCount > 1 ? "s" : ""})` : ""}`} value={money(pricing.mrpTotal || pricing.subtotal)} />
        {mrpSavings > 0 && <Row label="Discount on MRP" value={`− ${money(mrpSavings)}`} tone="green" />}
        {pricing.discount > 0 && <Row label={`Coupon${couponCode ? ` (${couponCode})` : ""}`} value={`− ${money(pricing.discount)}`} tone="green" />}
        <Row label="Delivery charges">
          {pricing.shipping > 0 ? money(pricing.shipping) : <span className="text-green-700">FREE</span>}
        </Row>
        {pricing.codFee > 0 && <Row label="Cash on delivery fee" value={money(pricing.codFee)} />}
        <div className="mt-2 flex items-center justify-between border-t border-dashed border-gray-200 pt-3 text-base font-bold text-gray-900">
          <dt>{totalLabel}</dt>
          <dd>{money(pricing.total)}</dd>
        </div>
        {walletUsed > 0 && (
          <>
            <Row label="Paid from wallet" value={`− ${money(walletUsed)}`} tone="green" />
            <div className="flex items-center justify-between pt-1 text-base font-bold text-gray-900">
              <dt>Amount payable</dt>
              <dd>{money(payable ?? pricing.total - walletUsed)}</dd>
            </div>
          </>
        )}
      </dl>
      {pricing.tax > 0 && <p className="mt-1 text-xs text-gray-500">Inclusive of all taxes (GST {money(pricing.tax)})</p>}
      {savings > 0 && (
        <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-800">You save {money(savings)} on this order</p>
      )}
    </div>
  );
}

export function FreeShippingMeter({ remaining, threshold }) {
  if (remaining == null || !threshold) return null;
  if (remaining <= 0) {
    return (
      <p className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
        <FiTruck className="h-4 w-4 shrink-0" aria-hidden /> Yay! Your order qualifies for free delivery.
      </p>
    );
  }
  const pct = Math.min(100, Math.max(0, Math.round(((threshold - remaining) / threshold) * 100)));
  return (
    <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
      <p className="flex items-center gap-2">
        <FiTruck className="h-4 w-4 shrink-0" aria-hidden /> Add items worth <strong>{money(remaining)}</strong> more for free delivery
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-amber-200" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progress towards free delivery">
        <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Enter a coupon code")
    .max(30, "Coupon codes are at most 30 characters")
    .regex(/^[A-Za-z0-9_-]+$/, "Coupon codes contain only letters and numbers"),
});

/** coupon: cart.coupon ({ code, discount, description } | { code, error } | null) */
export function CouponBox({ coupon, className }) {
  const [apply, { isLoading: applying }] = useApplyCouponMutation();
  const [remove, { isLoading: removing }] = useRemoveCouponMutation();
  const [open, setOpen] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(couponSchema), defaultValues: { code: "" } });

  const onApply = handleSubmit(async ({ code }) => {
    try {
      await apply(code.toUpperCase()).unwrap();
      toast.success(`Coupon ${code.toUpperCase()} applied`);
      reset({ code: "" });
      setOpen(false);
    } catch (err) {
      setError("code", { type: "server", message: errMsg(err) });
    }
  });

  const onRemove = async () => {
    try {
      await remove().unwrap();
      toast.info("Coupon removed");
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const applied = coupon?.code && !coupon.error;

  return (
    <div className={cn("rounded-xl border border-gray-200 bg-white p-4", className)}>
      <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
        <FiTag className="h-4 w-4 text-green-600" aria-hidden /> Coupons & offers
      </h2>
      {applied ? (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-green-800">{coupon.code} applied</p>
            <p className="truncate text-xs text-green-700">
              {coupon.discount > 0 ? `You save ${money(coupon.discount)}` : coupon.description || "Discount applied at checkout"}
            </p>
          </div>
          <Button size="sm" variant="ghost" onClick={onRemove} loading={removing} aria-label={`Remove coupon ${coupon.code}`}>
            <FiX aria-hidden /> Remove
          </Button>
        </div>
      ) : (
        <>
          {coupon?.error && (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              <span>
                <strong>{coupon.code}</strong>: {coupon.error}
              </span>
              <Button size="sm" variant="ghost" onClick={onRemove} loading={removing}>
                Remove
              </Button>
            </div>
          )}
          {open || coupon?.error ? (
            <form onSubmit={onApply} noValidate className="mt-3">
              <div className="flex gap-2">
                <label htmlFor="coupon-code" className="sr-only">
                  Coupon code
                </label>
                <Input
                  id="coupon-code"
                  placeholder="Enter coupon code"
                  autoComplete="off"
                  className="uppercase"
                  aria-invalid={Boolean(errors.code) || undefined}
                  aria-describedby={errors.code ? "coupon-code-err" : undefined}
                  {...register("code")}
                />
                <Button type="submit" variant="outline" loading={applying}>
                  Apply
                </Button>
              </div>
              {errors.code && (
                <p id="coupon-code-err" role="alert" className="mt-1 text-xs text-red-600">
                  {errors.code.message}
                </p>
              )}
            </form>
          ) : (
            <button type="button" onClick={() => setOpen(true)} className="mt-2 text-sm font-medium text-green-700 hover:underline">
              Have a coupon code? Apply it
            </button>
          )}
        </>
      )}
    </div>
  );
}
