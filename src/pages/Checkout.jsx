import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiCreditCard, FiDollarSign, FiGift, FiLock, FiMapPin, FiPlus, FiShoppingCart, FiTruck } from "react-icons/fi";
import { Badge, Button, Card, Checkbox, EmptyState, ErrorState, Field, Img, Modal, PageLoader, Skeleton, Spinner, Textarea } from "../components/ui/index.jsx";
import { useAddAddressMutation, useAddressesQuery, useCartQuery, usePlaceOrderMutation, useQuoteMutation, useWalletQuery } from "../api/shop.js";
import { useConfigQuery } from "../api/auth.js";
import { useLazyCheckPincodeQuery } from "../api/catalog.js";
import { errMsg, fieldErrors } from "../api/base.js";
import { cn, date, money, variantLabel } from "../lib/format.js";
import Seo from "../lib/seo.jsx";
import AddressForm, { AddressLines } from "./checkout/AddressForm.jsx";
import { CouponBox, PriceSummary } from "./checkout/CartParts.jsx";
import { usePayment } from "./checkout/payment.jsx";
import { Alert } from "../components/ui/fields.jsx";

const schema = z
  .object({
    addressId: z.string().min(1, "Choose a delivery address"),
    paymentMethod: z.enum(["online", "cod"]),
    useWallet: z.boolean(),
    giftWrap: z.boolean(),
    giftMessage: z.string().trim().max(300, "Gift message can be at most 300 characters"),
    notes: z.string().trim().max(500, "Delivery notes can be at most 500 characters"),
  })
  .refine((v) => !v.giftMessage || v.giftWrap, { path: ["giftMessage"], message: "Turn on gift wrap to add a message" });

function Step({ n, title, icon: Icon, children, action }) {
  return (
    <Card role="group" aria-labelledby={`step-${n}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={`step-${n}`} className="flex items-center gap-3 text-base font-semibold text-gray-900">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-green-600 text-sm font-bold text-white">{n}</span>
          {Icon && <Icon className="h-4 w-4 text-gray-400" aria-hidden />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </Card>
  );
}

function PayOption({ value, register, disabled, title, description, icon: Icon, extra }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition has-checked:border-green-600 has-checked:bg-green-50/60", disabled ? "cursor-not-allowed opacity-60" : "hover:border-gray-400")}>
      <input type="radio" value={value} disabled={disabled} className="mt-1 h-4 w-4 accent-green-600" {...register("paymentMethod")} />
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-gray-500" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-gray-900">{title}</span>
        <span className="block text-xs text-gray-500">{description}</span>
        {extra}
      </span>
    </label>
  );
}

export default function Checkout() {
  const navigate = useNavigate();
  const { data: config } = useConfigQuery();
  const { data: cart, isLoading: cartLoading, isError: cartIsError, error: cartError, refetch: refetchCart } = useCartQuery();
  const { data: addresses = [], isLoading: addrLoading, isError: addrIsError, error: addrError, refetch: refetchAddresses } = useAddressesQuery();
  const { data: walletData } = useWalletQuery({ limit: 1 });
  const walletBalance = walletData?.items?.balance || 0;
  const [runQuote, { isLoading: quoting, error: quoteError }] = useQuoteMutation();
  const [quote, setQuote] = useState(null);
  const quoteSeq = useRef(0);
  const [placeOrder] = usePlaceOrderMutation();
  const [addAddress] = useAddAddressMutation();
  const [checkPin, { data: pin }] = useLazyCheckPincodeQuery();
  const payment = usePayment();

  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(null);
  const [serverIssues, setServerIssues] = useState(null);
  const [addrOpen, setAddrOpen] = useState(false);
  const submitting = useRef(false);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { addressId: "", paymentMethod: "online", useWallet: false, giftWrap: false, giftMessage: "", notes: "" },
  });
  const [addressId, paymentMethod, walletOn, giftWrap] = useWatch({ control, name: ["addressId", "paymentMethod", "useWallet", "giftWrap"] });

  // Preselect the default (or first) address once addresses load.
  useEffect(() => {
    if (!addresses.length) return;
    const current = getValues("addressId");
    if (!current || !addresses.some((a) => a._id === current)) {
      setValue("addressId", (addresses.find((a) => a.isDefault) || addresses[0])._id, { shouldValidate: Boolean(current) });
    }
  }, [addresses, getValues, setValue]);

  const selected = addresses.find((a) => a._id === addressId);
  useEffect(() => {
    if (selected?.postalCode) checkPin(selected.postalCode, true);
  }, [selected?.postalCode, checkPin]);

  // COD rules: order value limit (server-enforced) and pincode serviceability (advisory).
  const codFee = config?.codFee || 0;
  const baseTotal = cart?.pricing?.total ?? 0;
  const codOverLimit = Boolean(config?.codMaxOrder) && baseTotal + codFee > config.codMaxOrder;
  const codUnavailableHere = pin?.serviceable && pin.codAvailable === false;
  const codDisabled = codOverLimit || codUnavailableHere;
  const method = codDisabled ? "online" : paymentMethod;
  const wantWallet = Boolean(walletOn) && method === "online" && walletBalance > 0;

  // Re-quote whenever cart contents, coupon, payment method or wallet usage change.
  const cartSig = useMemo(() => (cart?.items?.length ? cart.items.map((i) => `${i._id}:${i.qty}`).join("|") : null), [cart]);
  const couponCode = cart?.couponCode || null;
  useEffect(() => {
    if (!cartSig || placed) return;
    const seq = ++quoteSeq.current;
    runQuote({ paymentMethod: method, useWallet: wantWallet, ...(couponCode && { couponCode }) })
      .unwrap()
      .then((q) => seq === quoteSeq.current && setQuote(q))
      .catch(() => {});
  }, [cartSig, couponCode, method, wantWallet, placed, runQuote]);

  useEffect(() => {
    if (codDisabled && paymentMethod === "cod") setValue("paymentMethod", "online");
  }, [codDisabled, paymentMethod, setValue]);

  const summary = quote || cart;
  const lines = summary?.lines || [];
  const issues = serverIssues || summary?.issues || [];
  const itemCount = lines.reduce((s, l) => s + l.qty, 0);
  const couponError = summary?.coupon?.error;
  const canPlace = !placing && !payment.busy && lines.length > 0 && issues.length === 0 && Boolean(addressId) && !quoting && !couponError;

  const onPlace = handleSubmit(async (v) => {
    if (submitting.current || !canPlace) return;
    submitting.current = true;
    setPlacing(true);
    setServerIssues(null);
    try {
      const order = await placeOrder({
        addressId: v.addressId,
        paymentMethod: method,
        useWallet: wantWallet,
        ...(cart?.couponCode && { couponCode: cart.couponCode }),
        ...(v.notes && { notes: v.notes }),
        ...(v.giftWrap && { gift: { wrap: true, ...(v.giftMessage && { message: v.giftMessage }) } }),
      }).unwrap();
      setPlaced(order);
      if (order.status === "confirmed") {
        toast.success("Order placed successfully!");
        navigate(`/order-success/${order._id}`, { replace: true });
        return;
      }
      await payment.pay(order._id);
    } catch (err) {
      submitting.current = false;
      setPlacing(false);
      const code = err?.data?.error?.code;
      const msg = errMsg(err);
      switch (code) {
        case "CART_ISSUES":
          setServerIssues(err.data.error.details || []);
          refetchCart();
          toast.error(msg);
          window.scrollTo({ top: 0, behavior: "smooth" });
          break;
        case "COUPON_INVALID":
        case "OUT_OF_STOCK":
          refetchCart();
          toast.error(msg);
          break;
        case "COD_LIMIT":
          setValue("paymentMethod", "online");
          toast.error(`${msg}. Please pay online.`);
          break;
        case "WALLET_INSUFFICIENT":
          setValue("useWallet", false);
          toast.error(msg);
          break;
        case "ADDRESS_REQUIRED":
          setError("addressId", { type: "server", message: msg });
          refetchAddresses();
          break;
        case "CART_EMPTY":
          toast.error(msg);
          navigate("/cart");
          break;
        default: {
          const fe = fieldErrors(err);
          if (fe.notes) setError("notes", { type: "server", message: fe.notes });
          if (fe["gift.message"]) setError("giftMessage", { type: "server", message: fe["gift.message"] });
          toast.error(msg);
        }
      }
    }
  });

  // ------------------------------------------------------------------ render states
  if (placed) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <Seo title="Completing your order" noindex />
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
          <Spinner className="h-10 w-10" />
          <h1 className="text-xl font-semibold text-gray-900">Completing your order…</h1>
          <p className="text-sm text-gray-500">
            Order <strong>{placed.orderNumber}</strong> is reserved. Complete the payment to confirm it. Please don&apos;t close this window.
          </p>
          <Button variant="outline" to={`/account/orders/${placed._id}`}>
            View order
          </Button>
        </div>
        {payment.modal}
      </div>
    );
  }
  if (cartLoading || addrLoading) return <PageLoader label="Preparing checkout…" />;
  if (cartIsError) return <div className="mx-auto max-w-3xl px-4 py-10"><ErrorState error={cartError} onRetry={refetchCart} /></div>;
  if (!cart?.items?.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Seo title="Checkout" noindex />
        <EmptyState icon={FiShoppingCart} title="Your cart is empty" description="Add a few products to your cart before checking out." action={<Button to="/">Continue shopping</Button>} />
      </div>
    );
  }

  const payable = quote?.payable ?? summary?.payable;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-28 sm:py-8 lg:pb-8">
      <Seo title="Checkout" noindex />
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Checkout</h1>
        <span className="inline-flex items-center gap-1 text-xs text-gray-500">
          <FiLock aria-hidden /> Secure checkout
        </span>
      </div>

      {issues.length > 0 && (
        <Alert className="mb-5" title="Some items in your cart need attention">
          <ul className="mt-1 list-disc pl-5">
            {issues.map((i) => (
              <li key={i.key}>{i.message}</li>
            ))}
          </ul>
          <Link to="/cart" className="mt-2 inline-block font-semibold underline">
            Review your cart
          </Link>
        </Alert>
      )}

      <form onSubmit={onPlace} noValidate className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {/* ---------------------------------------------------------------- 1. Address */}
          <Step
            n={1}
            title="Delivery address"
            icon={FiMapPin}
            action={
              addresses.length > 0 && (
                <Button size="sm" variant="outline" onClick={() => setAddrOpen(true)}>
                  <FiPlus aria-hidden /> Add new
                </Button>
              )
            }
          >
            {addrIsError ? (
              <ErrorState error={addrError} onRetry={refetchAddresses} />
            ) : addresses.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center">
                <p className="text-sm text-gray-600">You don&apos;t have a saved address yet.</p>
                <Button className="mt-3" onClick={() => setAddrOpen(true)}>
                  <FiPlus aria-hidden /> Add a delivery address
                </Button>
              </div>
            ) : (
              <fieldset>
                <legend className="sr-only">Choose a delivery address</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {addresses.map((a) => (
                    <label
                      key={a._id}
                      className="flex cursor-pointer gap-3 rounded-xl border p-4 transition hover:border-gray-400 has-checked:border-green-600 has-checked:bg-green-50/60"
                    >
                      <input type="radio" value={a._id} className="mt-1 h-4 w-4 accent-green-600" {...register("addressId")} />
                      <span className="min-w-0 flex-1">
                        <span className="mb-1 flex flex-wrap gap-1">
                          <Badge className="capitalize">{a.type || "home"}</Badge>
                          {a.isDefault && <Badge tone="green">Default</Badge>}
                        </span>
                        <AddressLines address={a} />
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {errors.addressId && (
              <p role="alert" className="mt-2 text-sm text-red-600">
                {errors.addressId.message}
              </p>
            )}
            {selected && pin && (
              <p className="mt-3 flex items-center gap-2 text-sm text-gray-700">
                <FiTruck className="h-4 w-4 text-green-600" aria-hidden />
                {pin.serviceable ? (
                  <>
                    Estimated delivery by <strong>{date(pin.deliverBy, { weekday: "short", day: "numeric", month: "short" })}</strong>
                  </>
                ) : (
                  <span className="text-red-600">We don&apos;t deliver to {selected.postalCode} yet.</span>
                )}
              </p>
            )}
            {addresses.length > 0 && (
              <Link to="/account/addresses" className="mt-3 inline-block text-sm font-medium text-green-700 hover:underline">
                Manage addresses
              </Link>
            )}
          </Step>

          {/* ---------------------------------------------------------------- 2. Payment */}
          <Step n={2} title="Payment method" icon={FiCreditCard}>
            <fieldset className="space-y-3">
              <legend className="sr-only">Choose a payment method</legend>
              <PayOption
                value="online"
                register={register}
                icon={FiCreditCard}
                title="Pay online"
                description="UPI, credit / debit cards, net banking and wallets"
                extra={
                  <span className="mt-2 flex flex-wrap gap-1">
                    {["UPI", "Visa", "Mastercard", "RuPay", "Net banking"].map((t) => (
                      <span key={t} className="rounded border border-gray-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
                        {t}
                      </span>
                    ))}
                  </span>
                }
              />
              <PayOption
                value="cod"
                register={register}
                icon={FiDollarSign}
                disabled={codDisabled}
                title="Cash on delivery"
                description={
                  codOverLimit
                    ? `Not available for orders above ${money(config?.codMaxOrder)}`
                    : codUnavailableHere
                      ? `Not available for pincode ${selected?.postalCode}`
                      : `Pay in cash or UPI at your doorstep${codFee ? ` · ${money(codFee)} handling fee` : ""}`
                }
              />
            </fieldset>
            {walletBalance > 0 && (
              <div className="mt-4 rounded-xl border border-gray-200 p-4">
                <Checkbox
                  label={
                    <span>
                      Use wallet balance <strong>({money(walletBalance)} available)</strong>
                    </span>
                  }
                  disabled={method === "cod"}
                  {...register("useWallet")}
                />
                {method === "cod" ? (
                  <p className="mt-1 pl-6 text-xs text-gray-500">Wallet balance can&apos;t be combined with cash on delivery.</p>
                ) : (
                  wantWallet &&
                  quote?.walletUsed > 0 && (
                    <p className="mt-1 pl-6 text-xs text-green-700">
                      {money(quote.walletUsed)} will be paid from your wallet{quote.payable === 0 ? " — no further payment needed." : "."}
                    </p>
                  )
                )}
              </div>
            )}
          </Step>

          {/* ---------------------------------------------------------------- 3. Review */}
          <Step n={3} title="Review your order" icon={FiShoppingCart} action={<Link to="/cart" className="text-sm font-medium text-green-700 hover:underline">Edit cart</Link>}>
            <ul className="divide-y divide-gray-100">
              {lines.map((l) => (
                <li key={l.key} className="flex gap-3 py-3">
                  <Img src={l.image} alt="" w={120} className="h-16 w-16 shrink-0 rounded-lg border border-gray-100 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium text-gray-900">{l.name}</p>
                    <p className="text-xs text-gray-500">
                      {[variantLabel(l.attributes), `Qty ${l.qty}`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-gray-900">{money(l.lineTotal)}</p>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-4 border-t border-gray-100 pt-4">
              <div>
                <Checkbox
                  label={
                    <span className="inline-flex items-center gap-1">
                      <FiGift className="h-4 w-4 text-gray-500" aria-hidden /> This is a gift — wrap it (free)
                    </span>
                  }
                  {...register("giftWrap")}
                />
                {giftWrap && (
                  <Field label="Gift message" className="mt-3" error={errors.giftMessage?.message} hint="Printed on a card inside the package. Prices are hidden on the invoice slip.">
                    {(a) => <Textarea {...a} rows={3} maxLength={300} placeholder="Happy birthday! With love…" {...register("giftMessage")} />}
                  </Field>
                )}
              </div>
              <Field label="Delivery instructions (optional)" error={errors.notes?.message}>
                {(a) => <Textarea {...a} rows={2} maxLength={500} placeholder="E.g. call before delivery, leave with the security guard" {...register("notes")} />}
              </Field>
            </div>
          </Step>
        </div>

        {/* ---------------------------------------------------------------- Summary */}
        <aside className="space-y-4 lg:sticky lg:top-36 lg:self-start">
          <CouponBox coupon={quote?.coupon ?? cart.coupon} />
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Order summary</h2>
              {quoting && <Spinner className="h-4 w-4 border-2" />}
            </div>
            {quoteError && <Alert className="mb-3">{errMsg(quoteError)}</Alert>}
            {summary?.pricing ? (
              <PriceSummary
                pricing={summary.pricing}
                couponCode={summary.coupon?.discount ? summary.coupon.code : null}
                walletUsed={quote?.walletUsed || 0}
                payable={payable}
                itemCount={itemCount}
              />
            ) : (
              <Skeleton className="h-32 w-full" />
            )}
            <Button type="submit" size="lg" className="mt-4 hidden w-full lg:flex" loading={placing || payment.busy} disabled={!canPlace}>
              <FiLock aria-hidden />
              {method === "cod" || payable === 0 ? "Place order" : `Pay ${money(payable)}`}
            </Button>
            {couponError && <p className="mt-2 text-center text-xs text-red-600">Remove or replace the coupon above to continue.</p>}
            {!addressId && addresses.length === 0 && <p className="mt-2 text-center text-xs text-red-600">Add a delivery address to continue.</p>}
            <p className="mt-3 text-xs text-gray-500">
              By placing your order you agree to our{" "}
              <Link to="/terms" className="underline">
                Terms
              </Link>{" "}
              and{" "}
              <Link to="/returns-policy" className="underline">
                Returns policy
              </Link>
              .
            </p>
          </Card>
        </aside>

        {/* Mobile sticky action bar */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div>
              <p className="text-xs text-gray-500">{method === "cod" ? "Pay on delivery" : "To pay"}</p>
              <p className="text-lg font-bold text-gray-900">{money(payable ?? summary?.pricing?.total)}</p>
            </div>
            <Button type="submit" size="lg" loading={placing || payment.busy} disabled={!canPlace}>
              {method === "cod" || payable === 0 ? "Place order" : "Pay now"}
            </Button>
          </div>
        </div>
      </form>

      <Modal open={addrOpen} onClose={() => setAddrOpen(false)} title="Add a delivery address" size="lg">
        <AddressForm
          submitLabel="Save and deliver here"
          onCancel={() => setAddrOpen(false)}
          onSubmit={async (body) => {
            const created = await addAddress(body).unwrap();
            setValue("addressId", created._id, { shouldValidate: true });
            setAddrOpen(false);
            toast.success("Address saved");
          }}
        />
      </Modal>
      {payment.modal}
    </div>
  );
}
