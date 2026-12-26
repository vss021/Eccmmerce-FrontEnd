import { useState } from "react";
import { Link } from "react-router-dom";
import { FiCheck, FiInfo, FiPackage, FiX } from "react-icons/fi";
import { useDecideSellerReturnMutation, useSellerReturnsQuery } from "../../api/seller.js";
import { Badge, Button, Card, EmptyState, ErrorState, Img, PageHeader, Skeleton, StatusBadge, Tabs } from "../../components/ui/index.jsx";
import { act, useConfirm, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { dateTime, money, titleCase, variantLabel } from "../../lib/format.js";

const TABS = [{ value: "", label: "All" }, ...["requested", "approved", "picked_up", "refunded", "rejected"].map((s) => ({ value: s, label: titleCase(s) }))];
const refundToLabel = { source: "Original payment method", wallet: "ShopSphere wallet" };

function ReturnCard({ rr, busy, onAction }) {
  const order = rr.order || {};
  const item = order.items?.find((i) => String(i._id) === String(rr.item));
  const last = rr.history?.at(-1);
  return (
    <Card>
      <div className="flex flex-col gap-4 sm:flex-row">
        {item && <Img src={item.image} alt="" w={160} className="h-20 w-20 shrink-0 rounded-lg border border-gray-200 object-cover" />}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-medium text-gray-900">{item?.name || "Item"}</p>
              <p className="text-xs text-gray-500">
                {[item && variantLabel(item.attributes), item && `Qty ${item.qty}`, order._id && `Order ${order.orderNumber}`].filter(Boolean).join(" · ")}
              </p>
            </div>
            <StatusBadge status={rr.status} />
          </div>

          <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            <div>
              <dt className="inline text-gray-500">Reason: </dt>
              <dd className="inline font-medium text-gray-900">{titleCase(rr.reason)}</dd>
            </div>
            <div>
              <dt className="inline text-gray-500">Requested: </dt>
              <dd className="inline text-gray-900">{dateTime(rr.createdAt)}</dd>
            </div>
            <div>
              <dt className="inline text-gray-500">Refund: </dt>
              <dd className="inline font-medium tabular-nums text-gray-900">{money(rr.refundAmount)}</dd>
            </div>
            <div>
              <dt className="inline text-gray-500">Refund to: </dt>
              <dd className="inline text-gray-900">{refundToLabel[rr.refundTo] || titleCase(rr.refundTo || "")}</dd>
            </div>
          </dl>

          {rr.comment && <blockquote className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">“{rr.comment}”</blockquote>}

          {rr.images?.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Photos from the buyer">
              {rr.images.map((im, i) => (
                <li key={im.url + i}>
                  <a href={im.url} target="_blank" rel="noreferrer noopener" className="block overflow-hidden rounded-lg border border-gray-200 hover:border-green-600">
                    <Img src={im.url} alt={`Buyer photo ${i + 1}`} w={160} className="h-16 w-16 object-cover" />
                  </a>
                </li>
              ))}
            </ul>
          )}

          {last?.note && rr.status !== "requested" && <p className="text-xs text-gray-500">Note: {last.note}</p>}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {rr.status === "requested" && (
              <Button size="sm" onClick={() => onAction(rr, item, "approve")} disabled={busy}>
                <FiCheck aria-hidden /> Approve
              </Button>
            )}
            {rr.status === "approved" && (
              <Button size="sm" onClick={() => onAction(rr, item, "receive")} disabled={busy}>
                <FiPackage aria-hidden /> Mark received &amp; refund
              </Button>
            )}
            {["requested", "approved"].includes(rr.status) && (
              <Button size="sm" variant="outline" className="text-red-600" onClick={() => onAction(rr, item, "reject")} disabled={busy}>
                <FiX aria-hidden /> Reject
              </Button>
            )}
            {order._id && (
              <Link to={`/seller/orders/${order._id}`} className="ml-auto text-sm font-medium text-green-700 hover:underline">
                View order
              </Link>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function SellerReturns() {
  const [status, setStatus] = useParamState("status", "");
  const { data = [], isLoading, isFetching, isError, error, refetch } = useSellerReturnsQuery({ status });
  const [decide] = useDecideSellerReturnMutation();
  const [confirm, dialog] = useConfirm();
  const [busyId, setBusyId] = useState(null);

  const onAction = async (rr, item, action) => {
    const name = item?.name || "this item";
    let note;
    if (action === "approve") {
      const r = await confirm({
        title: "Approve return?",
        message: `The buyer will be asked to send back ${name}. You'll refund them once you receive it.`,
        confirmLabel: "Approve return",
        tone: "primary",
        input: { label: "Note for the buyer", required: false, maxLength: 300, placeholder: "Optional, e.g. pickup instructions" },
      });
      if (!r) return;
      note = r.value || undefined;
    } else if (action === "reject") {
      const r = await confirm({
        title: "Reject return?",
        message: `The item goes back to "delivered" and the buyer is notified. Explain why so they understand the decision.`,
        confirmLabel: "Reject return",
        input: { label: "Reason", required: true, minLength: 3, maxLength: 300, placeholder: "e.g. Item shows signs of use" },
      });
      if (!r) return;
      note = r.value;
    } else {
      const r = await confirm({
        title: "Mark as received and refund?",
        message: (
          <div className="space-y-2">
            <p>
              Confirm you've received <strong>{name}</strong> back in acceptable condition. This will immediately:
            </p>
            <ul className="ml-5 list-disc space-y-1">
              <li>
                refund <strong>{money(rr.refundAmount)}</strong> to the buyer ({(refundToLabel[rr.refundTo] || "original payment").toLowerCase()}),
              </li>
              <li>add the units back to your stock, and</li>
              <li>deduct the refund from your earnings.</li>
            </ul>
            <p>This can't be undone.</p>
          </div>
        ),
        confirmLabel: "Received — refund buyer",
        tone: "primary",
        input: { label: "Note", required: false, maxLength: 300, placeholder: "Optional, e.g. condition on arrival" },
      });
      if (!r) return;
      note = r.value || undefined;
    }
    setBusyId(rr._id);
    await act(decide({ id: rr._id, action, note }).unwrap(), { approve: "Return approved", reject: "Return rejected", receive: "Return received — buyer refunded" }[action]);
    setBusyId(null);
  };

  return (
    <div>
      <PageHeader title="Returns" description="Review return requests for your items." />

      <div className="mb-5 flex gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
        <FiInfo className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <div className="space-y-1">
          <p className="font-medium">How returns work</p>
          <ol className="ml-4 list-decimal space-y-0.5">
            <li>
              <strong>Approve</strong> a request so the buyer can send the item back (or <strong>reject</strong> it with a reason).
            </li>
            <li>
              When the parcel arrives, <strong>mark it received</strong>. That refunds the buyer straight away, restocks the item and deducts the refund from your earnings.
            </li>
          </ol>
        </div>
      </div>

      <Tabs tabs={TABS} value={status} onChange={setStatus} className="mb-5" />

      {isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading returns">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data.length ? (
        <EmptyState title={status ? `No ${titleCase(status).toLowerCase()} returns` : "No returns yet"} description="Return requests from buyers will appear here." />
      ) : (
        <div className={isFetching ? "space-y-3 opacity-60 transition-opacity" : "space-y-3 transition-opacity"}>
          {status === "" && data.some((r) => r.status === "requested") && (
            <p className="text-sm text-gray-600">
              <Badge tone="amber">{data.filter((r) => r.status === "requested").length}</Badge> waiting for your decision
            </p>
          )}
          {data.map((rr) => (
            <ReturnCard key={rr._id} rr={rr} busy={busyId === rr._id} onAction={onAction} />
          ))}
        </div>
      )}
      {dialog}
    </div>
  );
}
