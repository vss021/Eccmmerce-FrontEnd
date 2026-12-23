import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiArrowLeft, FiCheckCircle, FiExternalLink, FiGift, FiMapPin, FiPackage, FiTruck, FiXCircle } from "react-icons/fi";
import { useSellerOrderQuery, useUpdateSellerOrderItemMutation } from "../../api/seller.js";
import { Badge, Button, Card, ErrorState, Field, Img, Input, Modal, PageHeader, PageLoader, StatusBadge } from "../../components/ui/index.jsx";
import { DetailList, act, applyServerErrors, useConfirm } from "../../components/layout/DashboardLayout.jsx";
import { dateTime, money, titleCase, variantLabel } from "../../lib/format.js";

const payLabel = { cod: "Cash on delivery", online: "Paid online", wallet: "Wallet" };

/** Mirrors TRANSITIONS in back-end services/commerce.js (seller-allowed targets only). */
const NEXT = {
  confirmed: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["out_for_delivery", "delivered"],
  out_for_delivery: ["delivered"],
};
const ACTION = {
  packed: { label: "Mark packed", icon: FiPackage, variant: "primary" },
  shipped: { label: "Ship", icon: FiTruck, variant: "primary" },
  out_for_delivery: { label: "Out for delivery", icon: FiTruck, variant: "outline" },
  delivered: { label: "Mark delivered", icon: FiCheckCircle, variant: "outline" },
  cancelled: { label: "Cancel item", icon: FiXCircle, variant: "ghost" },
};

const shipSchema = z.object({
  carrier: z.string().trim().min(2, "Enter the courier name").max(60),
  trackingNumber: z.string().trim().min(3, "Enter the tracking / AWB number").max(60),
  url: z.union([z.literal(""), z.url("Enter a full link starting with https://").max(500)]),
});

function ShipModal({ item, onClose, onSubmit }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(shipSchema), defaultValues: { carrier: "", trackingNumber: "", url: "" } });

  const submit = handleSubmit(async (v) => {
    const err = await onSubmit({ carrier: v.carrier, trackingNumber: v.trackingNumber, ...(v.url && { url: v.url }) });
    if (err) applyServerErrors(err, setError, { rename: { "tracking.carrier": "carrier", "tracking.trackingNumber": "trackingNumber", "tracking.url": "url" } });
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Ship ${item.name}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="ship-form" loading={isSubmitting}>
            <FiTruck aria-hidden /> Mark shipped
          </Button>
        </>
      }
    >
      <form id="ship-form" onSubmit={submit} noValidate className="space-y-4">
        <p className="text-sm text-gray-600">The buyer gets an email with these tracking details.</p>
        <Field label="Courier" required error={errors.carrier?.message}>
          {(a) => <Input {...a} autoFocus placeholder="e.g. Delhivery, Blue Dart" autoComplete="off" {...register("carrier")} />}
        </Field>
        <Field label="Tracking number" required error={errors.trackingNumber?.message}>
          {(a) => <Input {...a} placeholder="AWB / consignment number" autoComplete="off" {...register("trackingNumber")} />}
        </Field>
        <Field label="Tracking link" error={errors.url?.message} hint="Optional. Where the buyer can track the parcel.">
          {(a) => <Input {...a} type="url" inputMode="url" placeholder="https://" {...register("url")} />}
        </Field>
      </form>
    </Modal>
  );
}

function ItemCard({ item, busy, onAction }) {
  const actions = NEXT[item.status] || [];
  const attrs = variantLabel(item.attributes);
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex gap-3 sm:gap-4">
        <Img src={item.image} alt="" w={160} className="h-20 w-20 shrink-0 rounded-lg border border-gray-200 object-cover" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              {item.slug ? (
                <Link to={`/product/${item.slug}`} className="font-medium text-gray-900 hover:text-green-700 hover:underline">
                  {item.name}
                </Link>
              ) : (
                <p className="font-medium text-gray-900">{item.name}</p>
              )}
              <p className="text-xs text-gray-500">
                {[attrs, item.sku && `SKU ${item.sku}`].filter(Boolean).join(" · ")}
              </p>
            </div>
            <StatusBadge status={item.status} />
          </div>
          <p className="text-sm text-gray-700">
            <span className="tabular-nums">
              {item.qty} × {money(item.unitPrice)}
            </span>
            <span className="mx-1.5 text-gray-300">|</span>
            <span className="font-medium tabular-nums text-gray-900">{money(item.lineTotal - (item.discount || 0))}</span>
            {item.discount > 0 && <span className="ml-1 text-xs text-gray-500">(after {money(item.discount)} coupon share)</span>}
          </p>
          {item.tracking?.trackingNumber && (
            <p className="text-sm text-gray-700">
              <FiTruck className="mr-1 inline h-4 w-4 text-gray-400" aria-hidden />
              {item.tracking.carrier} · <span className="font-mono">{item.tracking.trackingNumber}</span>
              {item.tracking.url && (
                <a href={item.tracking.url} target="_blank" rel="noreferrer noopener" className="ml-2 inline-flex items-center gap-1 text-green-700 hover:underline">
                  Track <FiExternalLink className="h-3 w-3" aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
            </p>
          )}
          {item.cancelReason && <p className="text-sm text-gray-600">Cancelled: {item.cancelReason}</p>}
          {item.refundedAmount > 0 && <p className="text-sm text-gray-600">Refunded {money(item.refundedAmount)}</p>}
        </div>
      </div>

      {actions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2 sm:pl-24">
          {actions.map((to) => {
            const a = ACTION[to];
            const Icon = a.icon;
            return (
              <Button key={to} size="sm" variant={a.variant} className={to === "cancelled" ? "text-red-600 hover:bg-red-50" : undefined} disabled={busy} onClick={() => onAction(item, to)}>
                <Icon aria-hidden /> {a.label}
              </Button>
            );
          })}
        </div>
      )}

      {item.history?.length > 0 && (
        <details className="mt-3 sm:pl-24">
          <summary className="cursor-pointer text-xs font-medium text-gray-500 hover:text-gray-800">Status history ({item.history.length})</summary>
          <ol className="mt-2 space-y-2 border-l border-gray-200 pl-4">
            {[...item.history].reverse().map((h, i) => (
              <li key={`${h.status}-${h.at}-${i}`} className="relative text-sm">
                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-gray-400" aria-hidden />
                <span className="font-medium text-gray-800">{titleCase(h.status || "")}</span>
                <span className="ml-2 text-xs text-gray-500">{dateTime(h.at)}</span>
                {h.note && <p className="text-xs text-gray-600">{h.note}</p>}
              </li>
            ))}
          </ol>
        </details>
      )}
    </li>
  );
}

export default function SellerOrderDetail() {
  const { id } = useParams();
  const { data: order, isLoading, isError, error, refetch } = useSellerOrderQuery(id);
  const [update] = useUpdateSellerOrderItemMutation();
  const [confirm, dialog] = useConfirm();
  const [busyId, setBusyId] = useState(null);
  const [shipping, setShipping] = useState(null);

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} title={error?.status === 404 ? "Order not found" : undefined} />;

  const run = async (item, body, success) => {
    setBusyId(item._id);
    const res = await act(update({ orderId: order._id, itemId: item._id, ...body }).unwrap(), success);
    setBusyId(null);
    return res;
  };

  const onAction = async (item, to) => {
    if (to === "shipped") return setShipping(item);
    if (to === "cancelled") {
      const r = await confirm({
        title: "Cancel this item?",
        message: (
          <>
            <strong>{item.name}</strong> will be cancelled, stock restored and any payment refunded to the buyer. This can't be undone.
          </>
        ),
        confirmLabel: "Cancel item",
        cancelLabel: "Keep item",
        input: { label: "Reason (shared with the buyer)", required: true, minLength: 3, maxLength: 300, placeholder: "e.g. Out of stock" },
      });
      if (!r) return;
      return run(item, { status: "cancelled", note: r.value }, "Item cancelled");
    }
    if (to === "delivered") {
      const ok = await confirm({
        title: "Mark as delivered?",
        message: "Only do this once the courier confirms delivery. The sale is credited to your pending balance and the return window starts.",
        confirmLabel: "Mark delivered",
        tone: "primary",
      });
      if (!ok) return;
      return run(item, { status: "delivered" }, "Marked delivered");
    }
    return run(item, { status: to }, `Marked ${titleCase(to).toLowerCase()}`);
  };

  const onShip = async (tracking) => {
    setBusyId(shipping._id);
    try {
      await update({ orderId: order._id, itemId: shipping._id, status: "shipped", tracking }).unwrap();
      setShipping(null);
      toast.success("Item shipped — the buyer has been notified");
      return null;
    } catch (e) {
      return e;
    } finally {
      setBusyId(null);
    }
  };

  const a = order.shippingAddress || {};
  const pending = order.items.filter((i) => ["confirmed", "packed"].includes(i.status)).length;

  return (
    <div>
      <Link to="/seller/orders" className="mb-3 inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
        <FiArrowLeft aria-hidden /> All orders
      </Link>
      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={`Placed ${dateTime(order.createdAt)}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            {pending > 0 && <Badge tone="amber">{pending} to fulfil</Badge>}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-end justify-between gap-2">
            <h2 className="text-base font-semibold text-gray-900">Your items</h2>
            <p className="text-sm text-gray-600">
              Your total <span className="font-semibold tabular-nums text-gray-900">{money(order.sellerTotal)}</span>
            </p>
          </div>
          <ul className="divide-y divide-gray-100">
            {order.items.map((item) => (
              <ItemCard key={item._id} item={item} busy={busyId === item._id} onAction={onAction} />
            ))}
          </ul>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-gray-900">
              <FiMapPin className="h-4 w-4 text-gray-400" aria-hidden /> Ship to
            </h2>
            <address className="text-sm not-italic leading-6 text-gray-700">
              <span className="font-medium text-gray-900">{a.fullName}</span>
              <br />
              {a.line1}
              {a.line2 && (
                <>
                  <br />
                  {a.line2}
                </>
              )}
              {a.landmark && (
                <>
                  <br />
                  Near {a.landmark}
                </>
              )}
              <br />
              {[a.city, a.state].filter(Boolean).join(", ")} {a.postalCode}
              {a.country && (
                <>
                  <br />
                  {a.country}
                </>
              )}
              {a.phone && (
                <>
                  <br />
                  <a href={`tel:${a.phone}`} className="text-green-700 hover:underline">
                    {a.phone}
                  </a>
                </>
              )}
            </address>
          </Card>

          <Card>
            <h2 className="mb-3 text-base font-semibold text-gray-900">Payment</h2>
            <DetailList
              className="sm:grid-cols-1"
              items={[
                ["Method", payLabel[order.payment?.method] || titleCase(order.payment?.method || "")],
                ["Status", <StatusBadge key="s" status={order.payment?.status} />],
              ]}
            />
            {order.payment?.method === "cod" && order.payment?.status !== "paid" && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Collect cash on delivery. The order is marked paid once every item is delivered.</p>
            )}
          </Card>

          {(order.gift?.wrap || order.gift?.message || order.notes) && (
            <Card>
              <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-gray-900">
                <FiGift className="h-4 w-4 text-gray-400" aria-hidden /> Buyer instructions
              </h2>
              <DetailList
                className="sm:grid-cols-1"
                items={[
                  order.gift?.wrap && ["Gift wrap", "Yes — please gift wrap and leave out the invoice"],
                  order.gift?.message && ["Gift message", <q key="m">{order.gift.message}</q>],
                  order.notes && ["Order notes", order.notes],
                ]}
              />
            </Card>
          )}
        </div>
      </div>

      {shipping && <ShipModal item={shipping} onClose={() => setShipping(null)} onSubmit={onShip} />}
      {dialog}
    </div>
  );
}
