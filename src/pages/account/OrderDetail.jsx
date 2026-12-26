import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiArrowLeft, FiDownload, FiGift, FiExternalLink, FiHelpCircle, FiRotateCcw, FiStar, FiTruck, FiXCircle } from "react-icons/fi";
import {
  Button,
  Card,
  ErrorState,
  Field,
  ImageInput,
  Img,
  Modal,
  PageLoader,
  RatingInput,
  Select,
  StatusBadge,
  Textarea,
  Input,
} from "../../components/ui/index.jsx";
import { useCancelOrderMutation, useCreateReturnMutation, useOrderQuery } from "../../api/shop.js";
import { useCreateReviewMutation } from "../../api/catalog.js";
import { downloadFile, errMsg, fieldErrors } from "../../api/base.js";
import { cn, date, dateTime, money, titleCase, variantLabel } from "../../lib/format.js";
import Seo from "../../lib/seo.jsx";
import { AddressLines } from "../checkout/AddressForm.jsx";
import { PriceSummary } from "../checkout/CartParts.jsx";
import { usePayment } from "../checkout/payment.jsx";
import { Alert } from "../../components/ui/fields.jsx";

const CANCELLABLE = ["pending", "confirmed", "packed"];
const REVIEWABLE = ["delivered", "return_requested", "returned", "refunded"];
const DAY = 86400_000;

const RETURN_REASONS = [
  ["damaged", "Item arrived damaged"],
  ["defective", "Item is defective or doesn't work"],
  ["wrong_item", "Received the wrong item"],
  ["not_as_described", "Item is not as described"],
  ["size_issue", "Size or fit issue"],
  ["changed_mind", "Changed my mind"],
  ["other", "Other"],
];
const REASON_LABEL = Object.fromEntries(RETURN_REASONS);

const CANCEL_REASONS = [
  "Ordered by mistake",
  "Found a better price elsewhere",
  "Delivery is taking too long",
  "Want to change address or payment method",
  "Changed my mind",
  "Other",
];

const PAYMENT_METHOD = { online: "Online payment", cod: "Cash on delivery", wallet: "ShopSphere wallet" };

/** Return window info for a delivered item (helpers keep Date.now() out of render bodies). */
function returnWindow(item) {
  if (item.status !== "delivered" || !item.returnable || !item.deliveredAt) return null;
  const until = new Date(new Date(item.deliveredAt).getTime() + (item.returnWindowDays ?? 7) * DAY);
  return { open: until.getTime() > Date.now(), until };
}
function isExpired(d) {
  return d ? new Date(d).getTime() < Date.now() : false;
}

// ------------------------------------------------------------------ Modals
const cancelSchema = z
  .object({ reason: z.string().min(1, "Choose a reason"), details: z.string().trim().max(250, "Keep it under 250 characters") })
  .refine((v) => v.reason !== "Other" || v.details.length >= 5, { path: ["details"], message: "Tell us a little more (at least 5 characters)" });

function CancelModal({ order, item, onClose }) {
  const [cancel] = useCancelOrderMutation();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(cancelSchema), defaultValues: { reason: "", details: "" } });

  const paidOnline = ["paid", "partially_refunded"].includes(order.payment?.status) && order.payment?.method !== "cod";
  const onSubmit = handleSubmit(async ({ reason, details }) => {
    const text = [reason, details].filter(Boolean).join(": ").slice(0, 300);
    try {
      await cancel({ id: order._id, reason: text, ...(item && { itemIds: [item._id] }) }).unwrap();
      toast.success(item ? `${item.name} was cancelled` : "Your order has been cancelled");
      onClose();
    } catch (err) {
      toast.error(errMsg(err));
    }
  });

  return (
    <Modal open onClose={isSubmitting ? undefined : onClose} title={item ? "Cancel item" : "Cancel order"}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <p className="text-sm text-gray-600">
          {item ? (
            <>
              You are cancelling <strong>{item.name}</strong> (Qty {item.qty}).
            </>
          ) : (
            <>
              All remaining items in order <strong>{order.orderNumber}</strong> will be cancelled.
            </>
          )}
        </p>
        <Field label="Reason for cancellation" required error={errors.reason?.message}>
          {(a) => (
            <Select {...a} {...register("reason")}>
              <option value="">Choose a reason</option>
              {CANCEL_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Anything else? (optional)" error={errors.details?.message}>
          {(a) => <Textarea {...a} rows={3} maxLength={250} {...register("details")} />}
        </Field>
        {paidOnline && (
          <Alert tone="blue">Your refund will go back to the original payment method within 5–7 business days. Any wallet amount is credited back instantly.</Alert>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Keep {item ? "item" : "order"}
          </Button>
          <Button type="submit" variant="danger" loading={isSubmitting}>
            Confirm cancellation
          </Button>
        </div>
      </form>
    </Modal>
  );
}

const returnSchema = z
  .object({
    reason: z.enum(RETURN_REASONS.map(([v]) => v), { error: "Choose a reason" }),
    comment: z.string().trim().max(1000, "Keep it under 1000 characters"),
    images: z.array(z.object({ url: z.string(), publicId: z.string().optional() })).max(5, "Up to 5 photos"),
    refundTo: z.enum(["source", "wallet"]),
  })
  .refine((v) => !["other", "damaged", "defective"].includes(v.reason) || v.comment.length >= 10, {
    path: ["comment"],
    message: "Please describe the problem (at least 10 characters)",
  });

function ReturnModal({ order, item, until, onClose }) {
  const [createReturn] = useCreateReturnMutation();
  const isCod = order.payment?.method === "cod";
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(returnSchema), defaultValues: { reason: "", comment: "", images: [], refundTo: isCod ? "wallet" : "source" } });

  const onSubmit = handleSubmit(async (v) => {
    try {
      await createReturn({
        orderId: order._id,
        itemId: item._id,
        reason: v.reason,
        ...(v.comment && { comment: v.comment }),
        ...(v.images.length && { images: v.images }),
        refundTo: isCod ? "wallet" : v.refundTo,
      }).unwrap();
      toast.success("Return requested. We'll update you once the seller reviews it.");
      onClose();
    } catch (err) {
      const fe = fieldErrors(err);
      ["reason", "comment", "images", "refundTo"].forEach((k) => fe[k] && setError(k, { type: "server", message: fe[k] }));
      toast.error(errMsg(err));
    }
  });

  const refundAmount = item.lineTotal - (item.discount || 0);

  return (
    <Modal open onClose={isSubmitting ? undefined : onClose} title="Request a return" size="lg">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="flex gap-3 rounded-lg bg-gray-50 p-3">
          <Img src={item.image} alt="" w={120} className="h-14 w-14 rounded-lg object-cover" />
          <div className="min-w-0 text-sm">
            <p className="line-clamp-2 font-medium text-gray-900">{item.name}</p>
            <p className="text-gray-500">
              Refund amount <strong className="text-gray-900">{money(refundAmount)}</strong> · return by {date(until)}
            </p>
          </div>
        </div>
        <Field label="Why are you returning this?" required error={errors.reason?.message}>
          {(a) => (
            <Select {...a} {...register("reason")}>
              <option value="" disabled>
                Choose a reason
              </option>
              {RETURN_REASONS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Comments" error={errors.comment?.message} hint="Describe the issue so the seller can resolve it quickly">
          {(a) => <Textarea {...a} rows={3} maxLength={1000} {...register("comment")} />}
        </Field>
        <div>
          <p className="mb-1 text-sm font-medium text-gray-700">Photos (optional, up to 5)</p>
          <Controller control={control} name="images" render={({ field }) => <ImageInput folder="returns" max={5} value={field.value} onChange={field.onChange} />} />
          {errors.images && <p className="mt-1 text-xs text-red-600" role="alert">{errors.images.message}</p>}
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-gray-700">Refund to</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className={cn("flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm has-checked:border-green-600 has-checked:bg-green-50/60", isCod && "cursor-not-allowed opacity-50")}>
              <input type="radio" value="source" disabled={isCod} className="mt-0.5 accent-green-600" {...register("refundTo")} />
              <span>
                <span className="block font-medium text-gray-900">Original payment method</span>
                <span className="text-xs text-gray-500">{isCod ? "Not available for cash on delivery orders" : "5–7 business days after pickup"}</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm has-checked:border-green-600 has-checked:bg-green-50/60">
              <input type="radio" value="wallet" className="mt-0.5 accent-green-600" {...register("refundTo")} />
              <span>
                <span className="block font-medium text-gray-900">ShopSphere wallet</span>
                <span className="text-xs text-gray-500">Instant once the return is approved</span>
              </span>
            </label>
          </div>
        </fieldset>
        <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Submit return request
          </Button>
        </div>
      </form>
    </Modal>
  );
}

const reviewSchema = z.object({
  rating: z.number().int().min(1, "Select a star rating").max(5),
  title: z.string().trim().max(120, "Keep the title under 120 characters"),
  comment: z.string().trim().max(3000, "Keep the review under 3000 characters"),
  images: z.array(z.object({ url: z.string(), publicId: z.string().optional() })).max(5, "Up to 5 photos"),
});

function ReviewModal({ item, onClose, onDone }) {
  const [createReview] = useCreateReviewMutation();
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(reviewSchema), defaultValues: { rating: 0, title: "", comment: "", images: [] } });
  const rating = useWatch({ control, name: "rating" });

  const onSubmit = handleSubmit(async (v) => {
    try {
      await createReview({
        productId: item.product,
        rating: v.rating,
        ...(v.title && { title: v.title }),
        ...(v.comment && { comment: v.comment }),
        ...(v.images.length && { images: v.images }),
      }).unwrap();
      toast.success("Thanks for your review!");
      onDone(item);
      onClose();
    } catch (err) {
      if (err?.status === 409) {
        toast.info("You've already reviewed this product.");
        onDone(item);
        onClose();
        return;
      }
      const fe = fieldErrors(err);
      ["rating", "title", "comment", "images"].forEach((k) => fe[k] && setError(k, { type: "server", message: fe[k] }));
      toast.error(errMsg(err));
    }
  });

  const labels = ["", "Terrible", "Bad", "Okay", "Good", "Excellent"];

  return (
    <Modal open onClose={isSubmitting ? undefined : onClose} title="Write a review" size="lg">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="flex gap-3">
          <Img src={item.image} alt="" w={120} className="h-14 w-14 rounded-lg object-cover" />
          <p className="line-clamp-2 text-sm font-medium text-gray-900">{item.name}</p>
        </div>
        <div>
          <p className="mb-1 text-sm font-medium text-gray-700">
            Your rating <span className="text-red-500">*</span>
          </p>
          <div className="flex items-center gap-3">
            <Controller control={control} name="rating" render={({ field }) => <RatingInput value={field.value} onChange={field.onChange} />} />
            {rating > 0 && <span className="text-sm text-gray-600">{labels[rating]}</span>}
          </div>
          {errors.rating && <p className="mt-1 text-xs text-red-600" role="alert">{errors.rating.message}</p>}
        </div>
        <Field label="Title" error={errors.title?.message}>
          {(a) => <Input {...a} maxLength={120} placeholder="Sum it up in a few words" {...register("title")} />}
        </Field>
        <Field label="Review" error={errors.comment?.message}>
          {(a) => <Textarea {...a} rows={4} maxLength={3000} placeholder="What did you like or dislike? How was the quality and fit?" {...register("comment")} />}
        </Field>
        <div>
          <p className="mb-1 text-sm font-medium text-gray-700">Add photos (optional)</p>
          <Controller control={control} name="images" render={({ field }) => <ImageInput folder="reviews" max={5} value={field.value} onChange={field.onChange} />} />
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Submit review
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ------------------------------------------------------------------ Page pieces
function Timeline({ history }) {
  const events = [...(history || [])].sort((a, b) => new Date(a.at) - new Date(b.at));
  if (!events.length) return <p className="text-sm text-gray-500">No updates yet.</p>;
  return (
    <ol className="relative space-y-5 border-l-2 border-gray-200 pl-5">
      {events.map((h, i) => {
        const last = i === events.length - 1;
        return (
          <li key={`${h.status}-${h.at}-${i}`} className="relative">
            <span
              className={cn(
                "absolute -left-[27px] top-1 h-3 w-3 rounded-full ring-4 ring-white",
                last ? "bg-green-600" : ["cancelled", "payment_failed"].includes(h.status) ? "bg-red-400" : "bg-gray-300"
              )}
              aria-hidden
            />
            <p className={cn("text-sm font-medium", last ? "text-gray-900" : "text-gray-700")}>{titleCase(h.status)}</p>
            <p className="text-xs text-gray-500">{dateTime(h.at)}</p>
            {h.note && <p className="mt-0.5 text-xs text-gray-600">{h.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}

function ItemCard({ item, canCancelItem, onCancel, onReturn, onReview, reviewed, existingReturn }) {
  const win = returnWindow(item);
  return (
    <li className="py-4">
      <div className="flex gap-3 sm:gap-4">
        <Link to={item.slug ? `/product/${item.slug}` : "#"} className="shrink-0">
          <Img src={item.image} alt={item.name} w={200} className="h-20 w-20 rounded-lg border border-gray-100 object-cover" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Link to={item.slug ? `/product/${item.slug}` : "#"} className="line-clamp-2 text-sm font-medium text-gray-900 hover:text-green-700">
              {item.name}
            </Link>
            <StatusBadge status={item.status} />
          </div>
          <p className="mt-0.5 text-xs text-gray-500">{[variantLabel(item.attributes), `Qty ${item.qty}`, `${money(item.unitPrice)} each`].filter(Boolean).join(" · ")}</p>
          <p className="mt-1 text-sm font-semibold text-gray-900">{money(item.lineTotal)}</p>

          {item.tracking?.trackingNumber && (
            <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-gray-600">
              <FiTruck className="h-3.5 w-3.5" aria-hidden />
              {item.tracking.carrier} · {item.tracking.trackingNumber}
              {item.tracking.url && /^https?:\/\//.test(item.tracking.url) && (
                <a href={item.tracking.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-medium text-green-700 hover:underline">
                  Track shipment <FiExternalLink className="h-3 w-3" aria-hidden />
                </a>
              )}
            </p>
          )}
          {item.status === "delivered" && item.deliveredAt && <p className="mt-1 text-xs text-gray-500">Delivered on {date(item.deliveredAt)}</p>}
          {item.status === "shipped" && item.shippedAt && <p className="mt-1 text-xs text-gray-500">Shipped on {date(item.shippedAt)}</p>}
          {item.status === "cancelled" && (
            <p className="mt-1 text-xs text-gray-500">
              Cancelled{item.cancelledAt ? ` on ${date(item.cancelledAt)}` : ""}
              {item.cancelReason ? ` · ${item.cancelReason}` : ""}
              {item.refundedAmount > 0 ? ` · ${money(item.refundedAmount)} refunded` : ""}
            </p>
          )}
          {win && (
            <p className={cn("mt-1 text-xs", win.open ? "text-gray-500" : "text-gray-400")}>
              {win.open ? `Return window open until ${date(win.until)}` : `Return window closed on ${date(win.until)}`}
            </p>
          )}
          {item.status === "delivered" && !item.returnable && <p className="mt-1 text-xs text-gray-400">This item is not eligible for return.</p>}

          <div className="mt-3 flex flex-wrap gap-2">
            {canCancelItem && (
              <Button size="sm" variant="outline" onClick={() => onCancel(item)}>
                <FiXCircle aria-hidden /> Cancel item
              </Button>
            )}
            {win?.open && !existingReturn && (
              <Button size="sm" variant="outline" onClick={() => onReturn(item, win.until)}>
                <FiRotateCcw aria-hidden /> Return
              </Button>
            )}
            {REVIEWABLE.includes(item.status) && !reviewed && (
              <Button size="sm" variant="outline" onClick={() => onReview(item)}>
                <FiStar aria-hidden /> Write a review
              </Button>
            )}
          </div>

          {item.history?.length > 1 && (
            <details className="mt-3 text-xs text-gray-600">
              <summary className="cursor-pointer font-medium text-gray-700">Item updates</summary>
              <ul className="mt-2 space-y-1">
                {[...item.history]
                  .sort((a, b) => new Date(b.at) - new Date(a.at))
                  .map((h, i) => (
                    <li key={i}>
                      <span className="font-medium">{titleCase(h.status)}</span> · {dateTime(h.at)}
                      {h.note ? ` · ${h.note}` : ""}
                    </li>
                  ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </li>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const { data: order, isLoading, isError, error, refetch } = useOrderQuery(id);
  const payment = usePayment({ onFailure: () => refetch() });
  const [dialog, setDialog] = useState(null); // { type: "cancel"|"return"|"review", item?, until? }
  const [reviewed, setReviewed] = useState(() => new Set());
  const [downloading, setDownloading] = useState(false);

  if (isLoading) return <PageLoader label="Loading order…" />;
  if (isError) {
    return (
      <div className="space-y-4">
        <Link to="/account/orders" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
          <FiArrowLeft aria-hidden /> All orders
        </Link>
        <ErrorState error={error} onRetry={error?.status === 404 ? undefined : refetch} title={error?.status === 404 ? "Order not found" : undefined} />
      </div>
    );
  }

  const items = order.items || [];
  const active = items.filter((i) => i.status !== "cancelled");
  const canCancelOrder = active.length > 0 && active.every((i) => CANCELLABLE.includes(i.status));
  const awaitingPayment = ["pending_payment", "payment_failed"].includes(order.status) && order.payment?.method === "online" && order.payment?.status !== "paid";
  const paymentExpired = awaitingPayment && isExpired(order.expiresAt);
  const returns = order.returns || [];
  const returnByItem = new Map(returns.filter((r) => r.status !== "rejected").map((r) => [String(r.item), r]));
  const itemName = (itemId) => items.find((i) => String(i._id) === String(itemId))?.name || "Item";
  const refunds = order.payment?.refunds || [];

  const downloadInvoice = async () => {
    setDownloading(true);
    try {
      await downloadFile(`/orders/${order._id}/invoice`, `invoice-${order.invoiceNumber}.pdf`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div>
      <Seo title={`Order ${order.orderNumber}`} noindex />
      <Link to="/account/orders" className="mb-3 inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
        <FiArrowLeft aria-hidden /> All orders
      </Link>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Order {order.orderNumber}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Placed on {dateTime(order.createdAt)} · {items.length} item{items.length === 1 ? "" : "s"} · {money(order.pricing?.total)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {order.invoiceNumber && (
            <Button variant="outline" size="sm" onClick={downloadInvoice} loading={downloading}>
              <FiDownload aria-hidden /> Invoice
            </Button>
          )}
          {canCancelOrder && (
            <Button variant="outline" size="sm" onClick={() => setDialog({ type: "cancel" })}>
              <FiXCircle aria-hidden /> Cancel order
            </Button>
          )}
          <Button variant="ghost" size="sm" to={`/contact?order=${encodeURIComponent(order.orderNumber)}`}>
            <FiHelpCircle aria-hidden /> Need help?
          </Button>
        </div>
      </div>

      {awaitingPayment && (
        <Alert tone={paymentExpired ? "red" : "amber"} className="mb-5" title={paymentExpired ? "Payment window expired" : order.payment?.status === "failed" ? "Payment failed" : "Payment pending"}>
          {paymentExpired ? (
            "This order will be cancelled automatically. Any amount debited will be refunded."
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Complete the payment{order.expiresAt ? ` before ${dateTime(order.expiresAt)}` : ""} to confirm your order. Items are reserved until then.
              </span>
              <Button size="sm" onClick={() => payment.pay(order._id)} loading={payment.busy} className="shrink-0">
                Retry payment · {money(order.pricing.total - (order.payment.walletUsed || 0))}
              </Button>
            </div>
          )}
        </Alert>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card>
            <h2 className="text-base font-semibold text-gray-900">Items</h2>
            <ul className="divide-y divide-gray-100">
              {items.map((it) => (
                <ItemCard
                  key={it._id}
                  item={it}
                  canCancelItem={CANCELLABLE.includes(it.status) && active.length > 1}
                  existingReturn={returnByItem.get(String(it._id))}
                  reviewed={reviewed.has(String(it.product))}
                  onCancel={(item) => setDialog({ type: "cancel", item })}
                  onReturn={(item, until) => setDialog({ type: "return", item, until })}
                  onReview={(item) => setDialog({ type: "review", item })}
                />
              ))}
            </ul>
          </Card>

          {returns.length > 0 && (
            <Card>
              <h2 className="mb-3 text-base font-semibold text-gray-900">Returns</h2>
              <ul className="divide-y divide-gray-100">
                {returns.map((r) => (
                  <li key={r._id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900">{itemName(r.item)}</p>
                      <p className="text-xs text-gray-500">
                        {REASON_LABEL[r.reason] || titleCase(r.reason)} · requested {date(r.createdAt)} · refund {money(r.refundAmount)} to{" "}
                        {r.refundTo === "wallet" ? "wallet" : "original payment method"}
                      </p>
                    </div>
                    <StatusBadge status={r.status} />
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card>
            <h2 className="mb-4 text-base font-semibold text-gray-900">Order timeline</h2>
            <Timeline history={order.history} />
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">Delivery address</h2>
            <AddressLines address={order.shippingAddress} />
            {(order.gift?.wrap || order.notes) && (
              <div className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm text-gray-600">
                {order.gift?.wrap && <p className="flex items-start gap-1.5"><FiGift className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> Gift wrapped{order.gift.message ? `: “${order.gift.message}”` : ""}</p>}
                {order.notes && <p>Note: {order.notes}</p>}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">Payment</h2>
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-gray-600">Method</dt>
                <dd className="font-medium text-gray-900">{PAYMENT_METHOD[order.payment?.method] || titleCase(order.payment?.method || "")}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-gray-600">Status</dt>
                <dd>
                  <StatusBadge status={order.payment?.status} />
                </dd>
              </div>
              {order.payment?.paidAt && (
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-600">Paid on</dt>
                  <dd className="text-gray-900">{dateTime(order.payment.paidAt)}</dd>
                </div>
              )}
              {order.payment?.providerPaymentId && (
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-600">Transaction ID</dt>
                  <dd className="truncate font-mono text-xs text-gray-900">{order.payment.providerPaymentId}</dd>
                </div>
              )}
              {order.invoiceNumber && (
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-600">Invoice</dt>
                  <dd className="text-gray-900">{order.invoiceNumber}</dd>
                </div>
              )}
            </dl>
            {refunds.length > 0 && (
              <div className="mt-3 border-t border-gray-100 pt-3">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Refunds</p>
                <ul className="space-y-1 text-sm">
                  {refunds.map((r, i) => (
                    <li key={r._id || i} className="flex justify-between gap-3">
                      <span className="text-gray-600">
                        {r.to === "wallet" ? "To wallet" : "To original method"} · {date(r.at)}
                      </span>
                      <span className="font-medium text-green-700">{money(r.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">Price breakdown</h2>
            <PriceSummary pricing={order.pricing} couponCode={order.coupon?.code} walletUsed={order.payment?.walletUsed || 0} itemCount={items.reduce((s, i) => s + i.qty, 0)} totalLabel="Order total" />
          </Card>
        </div>
      </div>

      {dialog?.type === "cancel" && <CancelModal order={order} item={dialog.item} onClose={() => setDialog(null)} />}
      {dialog?.type === "return" && <ReturnModal order={order} item={dialog.item} until={dialog.until} onClose={() => setDialog(null)} />}
      {dialog?.type === "review" && (
        <ReviewModal item={dialog.item} onClose={() => setDialog(null)} onDone={(it) => setReviewed((s) => new Set(s).add(String(it.product)))} />
      )}
      {payment.modal}
    </div>
  );
}
