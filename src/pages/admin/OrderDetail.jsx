import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiArrowLeft, FiCornerUpLeft, FiExternalLink, FiGift, FiTruck, FiXCircle } from "react-icons/fi";
import { useAdminCancelOrderMutation, useAdminOrderQuery, useAdminRefundOrderMutation, useAdminUpdateOrderItemMutation } from "../../api/admin.js";
import { act, applyServerErrors, DetailList, useConfirm } from "../../components/layout/DashboardLayout.jsx";
import { Badge, Button, Card, ErrorState, Field, Img, Input, Modal, PageHeader, PageLoader, StatusBadge, Textarea } from "../../components/ui/index.jsx";
import { cn, date, dateTime, money, titleCase, toPaise, variantLabel } from "../../lib/format.js";

const NEXT = {
  confirmed: ["packed"],
  packed: ["shipped"],
  shipped: ["out_for_delivery", "delivered"],
  out_for_delivery: ["delivered"],
};
const CANCELLABLE = ["pending", "confirmed", "packed"];
const ACTION_LABEL = { packed: "Mark packed", shipped: "Ship…", out_for_delivery: "Out for delivery", delivered: "Mark delivered" };
const PAYMENTS = { online: "Online", cod: "Cash on delivery", wallet: "Wallet" };

// ---------------------------------------------------------------- ship modal
const shipSchema = z.object({
  carrier: z.string().trim().min(2, "Enter the courier name").max(60),
  trackingNumber: z.string().trim().min(3, "Enter the tracking number").max(60),
  url: z.union([z.literal(""), z.string().trim().url("Enter a full URL (https://…)").max(500)]),
  note: z.string().trim().max(300).optional(),
});

function ShipModal({ order, item, onClose }) {
  const [update, { isLoading }] = useAdminUpdateOrderItemMutation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(shipSchema), defaultValues: { carrier: "", trackingNumber: "", url: "", note: "" } });
  const onSubmit = handleSubmit(async (v) => {
    try {
      await update({ orderId: order._id, itemId: item._id, status: "shipped", tracking: { carrier: v.carrier, trackingNumber: v.trackingNumber, ...(v.url && { url: v.url }) }, ...(v.note && { note: v.note }) }).unwrap();
      toast.success("Item marked as shipped — the customer has been notified");
      onClose();
    } catch (e) {
      applyServerErrors(e, setError, { rename: { "tracking.carrier": "carrier", "tracking.trackingNumber": "trackingNumber", "tracking.url": "url" } });
    }
  });
  return (
    <Modal
      open
      onClose={onClose}
      title="Ship item"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="ship-form" loading={isLoading}>
            <FiTruck aria-hidden /> Mark shipped
          </Button>
        </>
      }
    >
      <form id="ship-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        <p className="text-sm text-gray-600">
          {item.name} {variantLabel(item.attributes) && <span className="text-gray-500">({variantLabel(item.attributes)})</span>} × {item.qty}
        </p>
        <Field label="Courier" required error={errors.carrier?.message}>
          {(a) => <Input {...a} autoFocus placeholder="e.g. Delhivery" {...register("carrier")} />}
        </Field>
        <Field label="Tracking number" required error={errors.trackingNumber?.message}>
          {(a) => <Input {...a} {...register("trackingNumber")} />}
        </Field>
        <Field label="Tracking URL" error={errors.url?.message} hint="Optional link the customer can use to track the parcel.">
          {(a) => <Input {...a} type="url" inputMode="url" placeholder="https://" {...register("url")} />}
        </Field>
        <Field label="Internal note" error={errors.note?.message}>
          {(a) => <Input {...a} {...register("note")} />}
        </Field>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- refund modal
function RefundModal({ order, refundable, onClose }) {
  const [refund, { isLoading }] = useAdminRefundOrderMutation();
  const max = refundable / 100;
  const schema = useMemo(
    () =>
      z.object({
        amount: z
          .string()
          .trim()
          .regex(/^\d+(\.\d{1,2})?$/, "Enter an amount in rupees, e.g. 249.50")
          .refine((v) => Number(v) > 0, "Amount must be more than ₹0")
          .refine((v) => toPaise(v) <= refundable, `Can't exceed the refundable balance of ${money(refundable)}`),
        reason: z.string().trim().min(3, "Enter at least 3 characters").max(300),
        to: z.enum(["wallet", "source"]),
      }),
    [refundable]
  );
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { amount: "", reason: "", to: "wallet" } });
  const onSubmit = handleSubmit(async (v) => {
    try {
      await refund({ id: order._id, amount: toPaise(v.amount), reason: v.reason, to: v.to }).unwrap();
      toast.success(`Refund of ₹${Number(v.amount).toLocaleString("en-IN")} issued`);
      onClose();
    } catch (e) {
      applyServerErrors(e, setError);
    }
  });
  return (
    <Modal
      open
      onClose={onClose}
      title="Manual refund"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="refund-form" variant="warning" loading={isLoading}>
            Issue refund
          </Button>
        </>
      }
    >
      <form id="refund-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Goodwill / manual refunds are not linked to an item and do not restock inventory. Refundable balance: <strong>{money(refundable)}</strong>
        </p>
        <Field label="Amount (₹)" required error={errors.amount?.message} hint={`Up to ₹${max.toLocaleString("en-IN")}`}>
          {(a) => <Input {...a} inputMode="decimal" autoFocus placeholder="0.00" {...register("amount")} />}
        </Field>
        <Field label="Reason" required error={errors.reason?.message}>
          {(a) => <Textarea {...a} rows={3} placeholder="e.g. Late delivery compensation" {...register("reason")} />}
        </Field>
        <fieldset>
          <legend className="text-sm font-medium text-gray-700">Refund to</legend>
          <div className="mt-2 space-y-2">
            <label className="flex items-start gap-2 text-sm">
              <input type="radio" value="wallet" className="mt-0.5 accent-green-600" {...register("to")} />
              <span>
                ShopSphere wallet <span className="block text-xs text-gray-500">Instant; the customer can use it on their next order.</span>
              </span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="radio" value="source" className="mt-0.5 accent-green-600" {...register("to")} disabled={order.payment.method === "cod"} />
              <span className={cn(order.payment.method === "cod" && "text-gray-400")}>
                Original payment method{" "}
                <span className="block text-xs text-gray-500">{order.payment.method === "cod" ? "Not available for cash on delivery." : "Takes 5–7 business days via the payment provider."}</span>
              </span>
            </label>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- page
export default function AdminOrderDetail() {
  const { id } = useParams();
  const { data: order, isLoading, isError, error, refetch, isFetching } = useAdminOrderQuery(id);
  const [updateItem, itemState] = useAdminUpdateOrderItemMutation();
  const [cancel, cancelState] = useAdminCancelOrderMutation();
  const [confirm, dialog] = useConfirm();
  const [selected, setSelected] = useState(() => new Set());
  const [shipItem, setShipItem] = useState(null);
  const [refundOpen, setRefundOpen] = useState(false);

  const timeline = useMemo(() => {
    if (!order) return [];
    const ev = (order.history || []).map((h) => ({ ...h, scope: "Order" }));
    for (const it of order.items) for (const h of it.history || []) ev.push({ ...h, scope: it.name });
    return ev.sort((a, b) => new Date(b.at) - new Date(a.at));
  }, [order]);

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const cancellable = order.items.filter((i) => CANCELLABLE.includes(i.status));
  const sel = cancellable.filter((i) => selected.has(i._id));
  const refunded = (order.payment.refunds || []).reduce((s, r) => s + (r.amount || 0), 0);
  const paid = ["paid", "partially_refunded"].includes(order.payment.status) ? order.pricing.total : 0;
  const refundable = Math.max(0, paid - refunded);
  const busyItem = itemState.isLoading ? itemState.originalArgs?.itemId : null;
  const p = order.pricing;
  const a = order.shippingAddress || {};

  const toggle = (itemId) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(itemId)) n.delete(itemId);
      else n.add(itemId);
      return n;
    });

  const doCancel = async (items) => {
    const all = items.length === cancellable.length;
    const r = await confirm({
      title: all && cancellable.length === order.items.length ? "Cancel the whole order?" : `Cancel ${items.length} item${items.length === 1 ? "" : "s"}?`,
      message: (
        <>
          <ul className="mb-2 list-disc pl-5">
            {items.map((i) => (
              <li key={i._id}>
                {i.name} × {i.qty}
              </li>
            ))}
          </ul>
          Stock is restored and anything already paid for these items is refunded automatically. The customer is notified.
        </>
      ),
      confirmLabel: "Cancel items",
      cancelLabel: "Keep",
      input: { label: "Reason", required: true, minLength: 3, maxLength: 300, placeholder: "e.g. Out of stock at seller" },
    });
    if (!r) return;
    const res = await act(cancel({ id: order._id, itemIds: items.map((i) => i._id), reason: r.value }).unwrap(), "Items cancelled");
    if (res) setSelected(new Set());
  };

  const advance = async (item, to) => {
    if (to === "shipped") return setShipItem(item);
    const ok = await confirm({ title: `${ACTION_LABEL[to]}?`, message: `${item.name} × ${item.qty} will move to “${titleCase(to)}”. The customer is notified.`, confirmLabel: ACTION_LABEL[to], tone: "primary" });
    if (!ok) return;
    await act(updateItem({ orderId: order._id, itemId: item._id, status: to }).unwrap(), `Item marked ${titleCase(to).toLowerCase()}`);
  };

  return (
    <div className={cn("space-y-6 transition-opacity", isFetching && "opacity-80")}>
      <Link to="/admin/orders" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
        <FiArrowLeft aria-hidden /> All orders
      </Link>
      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <span>Placed {dateTime(order.createdAt)}</span>
            {order.invoiceNumber && <span>· Invoice {order.invoiceNumber}</span>}
          </span>
        }
        actions={
          <>
            {cancellable.length > 0 && (
              <Button variant="outline" onClick={() => doCancel(sel.length ? sel : cancellable)} loading={cancelState.isLoading}>
                <FiXCircle aria-hidden /> {sel.length ? `Cancel selected (${sel.length})` : "Cancel order"}
              </Button>
            )}
            <Button variant="warning" onClick={() => setRefundOpen(true)} disabled={refundable <= 0} title={refundable <= 0 ? "Nothing left to refund" : undefined}>
              <FiCornerUpLeft aria-hidden /> Manual refund
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {/* items */}
          <section aria-labelledby="items-h" className="rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-5">
              <h2 id="items-h" className="font-semibold text-gray-900">
                Items ({order.items.length})
              </h2>
              {cancellable.length > 0 && <p className="text-xs text-gray-500">Tick items to cancel just those.</p>}
            </div>
            <ul className="divide-y divide-gray-100">
              {order.items.map((it) => {
                const canCancel = CANCELLABLE.includes(it.status);
                const next = NEXT[it.status] || [];
                const loading = busyItem === it._id;
                return (
                  <li key={it._id} className="flex gap-3 px-4 py-4 sm:px-5">
                    <div className="w-5 shrink-0 pt-1">
                      {canCancel && (
                        <input type="checkbox" className="h-4 w-4 accent-green-600" checked={selected.has(it._id)} onChange={() => toggle(it._id)} aria-label={`Select ${it.name} for cancellation`} />
                      )}
                    </div>
                    <Img src={it.image} alt="" w={120} className="h-16 w-16 shrink-0 rounded-md border object-cover" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link to={`/product/${it.slug}`} target="_blank" rel="noreferrer" className="font-medium text-gray-900 hover:text-green-700 hover:underline">
                            {it.name}
                          </Link>
                          <p className="text-xs text-gray-500">
                            {variantLabel(it.attributes) && `${variantLabel(it.attributes)} · `}SKU {it.sku || "—"}
                          </p>
                          <p className="text-xs text-gray-500">
                            Seller: {it.seller?.fullName || "—"} {it.seller?.email && <span className="text-gray-400">({it.seller.email})</span>}
                          </p>
                        </div>
                        <StatusBadge status={it.status} />
                      </div>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-gray-600 sm:grid-cols-4">
                        <div>
                          <dt className="text-gray-500">Qty × price</dt>
                          <dd className="tabular-nums text-gray-900">
                            {it.qty} × {money(it.unitPrice)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-gray-500">Line total</dt>
                          <dd className="tabular-nums text-gray-900">{money(it.lineTotal - (it.discount || 0))}</dd>
                        </div>
                        <div>
                          <dt className="text-gray-500">Coupon share</dt>
                          <dd className="tabular-nums">{it.discount ? `−${money(it.discount)}` : "—"}</dd>
                        </div>
                        <div>
                          <dt className="text-gray-500">GST {it.taxRate}% (incl.)</dt>
                          <dd className="tabular-nums">{money(it.taxAmount)}</dd>
                        </div>
                        <div>
                          <dt className="text-gray-500">Commission</dt>
                          <dd className="tabular-nums">{it.commissionRate}%</dd>
                        </div>
                        {it.refundedAmount > 0 && (
                          <div>
                            <dt className="text-gray-500">Refunded</dt>
                            <dd className="tabular-nums">{money(it.refundedAmount)}</dd>
                          </div>
                        )}
                      </dl>
                      {it.tracking?.trackingNumber && (
                        <p className="text-xs text-gray-600">
                          <FiTruck className="mr-1 inline h-3.5 w-3.5" aria-hidden />
                          {it.tracking.carrier} · {it.tracking.trackingNumber}
                          {it.tracking.url && (
                            <a href={it.tracking.url} target="_blank" rel="noreferrer" className="ml-1 text-green-700 hover:underline">
                              Track <FiExternalLink className="inline h-3 w-3" aria-hidden />
                            </a>
                          )}
                          {it.shippedAt && <span className="text-gray-400"> · shipped {date(it.shippedAt)}</span>}
                        </p>
                      )}
                      {it.status === "cancelled" && it.cancelReason && <p className="text-xs text-gray-500">Cancelled: {it.cancelReason}</p>}
                      {(next.length > 0 || canCancel) && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {next.map((to) => (
                            <Button key={to} size="sm" variant={to === "delivered" ? "primary" : "outline"} onClick={() => advance(it, to)} loading={loading} aria-label={`${ACTION_LABEL[to]}: ${it.name}`}>
                              {ACTION_LABEL[to]}
                            </Button>
                          ))}
                          {canCancel && (
                            <Button size="sm" variant="ghost" className="text-red-600" onClick={() => doCancel([it])} disabled={cancelState.isLoading} aria-label={`Cancel ${it.name}`}>
                              Cancel item
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* returns */}
          {order.returns?.length > 0 && (
            <Card>
              <h2 className="mb-3 font-semibold text-gray-900">Returns</h2>
              <ul className="divide-y divide-gray-100 text-sm">
                {order.returns.map((r) => {
                  const it = order.items.find((i) => String(i._id) === String(r.item));
                  return (
                    <li key={r._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900">{it?.name || "Item"}</p>
                        <p className="text-xs text-gray-500">
                          {titleCase(r.reason)} · requested {date(r.createdAt)} · refund {money(r.refundAmount)} to {r.refundTo}
                        </p>
                        {r.comment && <p className="text-xs text-gray-600">“{r.comment}”</p>}
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={r.status} />
                        <Link to={`/admin/returns?status=${r.status}`} className="text-xs font-medium text-green-700 hover:underline">
                          Manage
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          {/* timeline */}
          <Card>
            <h2 className="mb-3 font-semibold text-gray-900">History</h2>
            {timeline.length ? (
              <ol className="relative space-y-4 border-l border-gray-200 pl-5">
                {timeline.map((h, i) => (
                  <li key={i} className="relative text-sm">
                    <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-green-600" aria-hidden />
                    <p className="text-gray-900">
                      <span className="font-medium">{titleCase(h.status || "")}</span> <span className="text-gray-500">· {h.scope}</span>
                    </p>
                    {h.note && <p className="text-xs text-gray-600">{h.note}</p>}
                    <p className="text-xs text-gray-400">{dateTime(h.at)}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-gray-500">No history recorded.</p>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 font-semibold text-gray-900">Customer</h2>
            <DetailList
              className="sm:grid-cols-1"
              items={[
                [
                  "Account",
                  order.user ? (
                    <Link key="u" to={`/admin/users/${order.user._id}`} className="text-green-700 hover:underline">
                      {order.user.fullName || order.user.email}
                    </Link>
                  ) : (
                    "Deleted user"
                  ),
                ],
                ["Email", order.user?.email],
                ["Phone", order.user?.phone],
              ]}
            />
            <h3 className="mb-1 mt-4 text-xs font-medium uppercase tracking-wide text-gray-500">Ship to</h3>
            <address className="text-sm not-italic text-gray-800">
              {a.fullName}
              <br />
              {a.line1}
              {a.line2 && <>, {a.line2}</>}
              {a.landmark && (
                <>
                  <br />
                  Near {a.landmark}
                </>
              )}
              <br />
              {a.city}, {a.state} {a.postalCode}
              {a.phone && (
                <>
                  <br />
                  {a.phone}
                </>
              )}
            </address>
            {order.notes && (
              <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                <span className="font-medium">Order note:</span> {order.notes}
              </p>
            )}
            {(order.gift?.wrap || order.gift?.message) && (
              <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900">
                <FiGift className="mr-1 inline" aria-hidden />
                {order.gift.wrap ? "Gift wrap requested" : "Gift"}
                {order.gift.message && <>: “{order.gift.message}”</>}
              </p>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold text-gray-900">Summary</h2>
            <dl className="space-y-1.5 text-sm">
              {[
                ["Subtotal", money(p.subtotal)],
                p.mrpTotal > p.subtotal && ["MRP savings", `−${money(p.mrpTotal - p.subtotal)}`],
                p.discount > 0 && [`Coupon${order.coupon?.code ? ` (${order.coupon.code})` : ""}`, `−${money(p.discount)}`],
                ["Shipping", p.shipping ? money(p.shipping) : "Free"],
                p.codFee > 0 && ["COD fee", money(p.codFee)],
                ["GST (included)", money(p.tax)],
              ]
                .filter(Boolean)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="text-gray-600">{k}</dt>
                    <dd className="tabular-nums text-gray-900">{v}</dd>
                  </div>
                ))}
              <div className="flex justify-between gap-3 border-t border-gray-100 pt-2 font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{money(p.total)}</dd>
              </div>
            </dl>
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold text-gray-900">Payment</h2>
            <DetailList
              className="sm:grid-cols-1"
              items={[
                ["Method", PAYMENTS[order.payment.method] || titleCase(order.payment.method)],
                ["Status", <StatusBadge key="ps" status={order.payment.status} />],
                ["Provider", order.payment.provider],
                ["Payment ID", order.payment.providerPaymentId && <code key="pid" className="text-xs">{order.payment.providerPaymentId}</code>],
                ["Paid", order.payment.paidAt && dateTime(order.payment.paidAt)],
                ["Wallet used", order.payment.walletUsed > 0 && money(order.payment.walletUsed)],
                ["Refunded", refunded > 0 && money(refunded)],
                ["Refundable", money(refundable)],
              ]}
            />
            {order.payment.refunds?.length > 0 && (
              <>
                <h3 className="mb-2 mt-4 text-xs font-medium uppercase tracking-wide text-gray-500">Refunds</h3>
                <ul className="divide-y divide-gray-100 text-sm">
                  {order.payment.refunds.map((r, i) => (
                    <li key={r._id || i} className="py-2">
                      <div className="flex justify-between gap-2">
                        <span className="font-medium tabular-nums">{money(r.amount)}</span>
                        <Badge tone={r.to === "wallet" ? "green" : "blue"}>{r.to === "wallet" ? "Wallet" : "Source"}</Badge>
                      </div>
                      {r.reason && <p className="text-xs text-gray-600">{r.reason}</p>}
                      <p className="text-xs text-gray-400">
                        {dateTime(r.at)}
                        {r.providerRefundId && ` · ${r.providerRefundId}`}
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
        </div>
      </div>

      {shipItem && <ShipModal order={order} item={shipItem} onClose={() => setShipItem(null)} />}
      {refundOpen && <RefundModal order={order} refundable={refundable} onClose={() => setRefundOpen(false)} />}
      {dialog}
    </div>
  );
}
