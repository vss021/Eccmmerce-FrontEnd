import { useState } from "react";
import { Link } from "react-router-dom";
import { FiCheck, FiChevronDown, FiPackage, FiX } from "react-icons/fi";
import { useAdminDecideReturnMutation, useAdminReturnsQuery } from "../../api/admin.js";
import { Button, Card, EmptyState, ErrorState, Img, PageHeader, Skeleton, StatusBadge, Tabs } from "../../components/ui/index.jsx";
import { act, useConfirm, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { cn, date, dateTime, money, titleCase, variantLabel } from "../../lib/format.js";

const STATUSES = [
  { value: "requested", label: "Requested" },
  { value: "approved", label: "Approved" },
  { value: "picked_up", label: "Picked up" },
  { value: "refunded", label: "Refunded" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

function ReturnCard({ rr, onAction, busy }) {
  const [open, setOpen] = useState(false);
  const item = rr.order?.items?.find((i) => String(i._id) === String(rr.item));
  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm text-gray-500">
            Order{" "}
            {rr.order ? (
              <Link to={`/admin/orders/${rr.order._id}`} className="font-semibold text-green-700 hover:underline">
                {rr.order.orderNumber}
              </Link>
            ) : (
              "—"
            )}{" "}
            · requested {date(rr.createdAt)}
          </p>
          <p className="text-sm text-gray-700">
            {rr.user?.fullName || "Customer"}
            {rr.user?.email && <span className="text-gray-500"> · {rr.user.email}</span>}
          </p>
        </div>
        <StatusBadge status={rr.status} />
      </div>

      <div className="flex gap-3">
        {item?.image ? <Img src={item.image} alt="" w={160} className="h-16 w-16 shrink-0 rounded-lg border object-cover" /> : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border bg-gray-50"><FiPackage className="h-6 w-6 text-gray-400" aria-hidden /></div>}
        <div className="min-w-0 text-sm">
          <p className="font-medium text-gray-900">{item?.name || "Item"}</p>
          <p className="text-xs text-gray-500">
            {[variantLabel(item?.attributes), item?.sku && `SKU ${item.sku}`, item && `Qty ${item.qty}`].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-1 text-gray-700">
            <span className="font-medium">Reason:</span> {titleCase(rr.reason)}
          </p>
        </div>
      </div>

      {rr.comment && <p className="whitespace-pre-line rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">“{rr.comment}”</p>}
      {rr.images?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {rr.images.map((img, i) => (
            <a key={img.url + i} href={img.url} target="_blank" rel="noreferrer" className="block h-16 w-16 overflow-hidden rounded-lg border">
              <Img src={img.url} alt={`Return photo ${i + 1}`} w={160} className="h-full w-full object-cover" />
            </a>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
        <p className="text-sm">
          Refund <span className="font-semibold text-gray-900">{money(rr.refundAmount)}</span> <span className="text-gray-500">to {rr.refundTo === "wallet" ? "wallet" : "original payment method"}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {rr.status === "requested" && (
            <Button size="sm" onClick={() => onAction(rr, "approve")} disabled={busy}>
              <FiCheck className="h-4 w-4" aria-hidden /> Approve
            </Button>
          )}
          {rr.status === "approved" && (
            <Button size="sm" onClick={() => onAction(rr, "receive")} disabled={busy}>
              <FiPackage className="h-4 w-4" aria-hidden /> Mark received & refund
            </Button>
          )}
          {["requested", "approved"].includes(rr.status) && (
            <Button size="sm" variant="outline" onClick={() => onAction(rr, "reject")} disabled={busy}>
              <FiX className="h-4 w-4" aria-hidden /> Reject
            </Button>
          )}
        </div>
      </div>

      {rr.history?.length > 0 && (
        <div>
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-800">
            <FiChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} aria-hidden /> History ({rr.history.length})
          </button>
          {open && (
            <ol className="mt-2 space-y-1 border-l border-gray-200 pl-3 text-xs text-gray-600">
              {rr.history.map((h, i) => (
                <li key={i}>
                  <span className="font-medium text-gray-800">{titleCase(h.status)}</span> · {dateTime(h.at)}
                  {h.note && <span className="text-gray-500"> — {h.note}</span>}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </Card>
  );
}

export default function Returns() {
  const [status, setStatus] = useParamState("status", "requested");
  const { data = [], isLoading, isError, error, refetch, isFetching } = useAdminReturnsQuery(status === "all" ? {} : { status });
  const [decide] = useAdminDecideReturnMutation();
  const [confirm, dialog] = useConfirm();
  const [busyId, setBusyId] = useState(null);

  const onAction = async (rr, action) => {
    let note;
    if (action === "approve") {
      const r = await confirm({
        title: "Approve this return?",
        message: "The customer will be told to hand the item over for pickup. You'll refund once it's received.",
        confirmLabel: "Approve",
        tone: "primary",
        input: { label: "Note (optional)", required: false, maxLength: 300 },
      });
      if (!r) return;
      note = r.value;
    } else if (action === "reject") {
      const r = await confirm({
        title: "Reject this return?",
        message: "The item goes back to delivered and the customer is notified with your note.",
        confirmLabel: "Reject return",
        input: { label: "Reason shown to the customer", required: true, minLength: 3, maxLength: 300 },
      });
      if (!r) return;
      note = r.value;
    } else {
      const r = await confirm({
        title: "Mark as received and refund?",
        message: (
          <ul className="list-disc space-y-1 pl-5">
            <li>The item is restocked.</li>
            <li>
              The buyer is refunded <strong>{money(rr.refundAmount)}</strong> to their {rr.refundTo === "wallet" ? "wallet" : "original payment method"}.
            </li>
            <li>The seller's balance is debited for the refund.</li>
          </ul>
        ),
        confirmLabel: "Receive & refund",
        tone: "primary",
        input: { label: "Note (optional)", required: false, maxLength: 300 },
      });
      if (!r) return;
      note = r.value;
    }
    setBusyId(rr._id);
    await act(decide({ id: rr._id, action, note: note || undefined }).unwrap(), { approve: "Return approved", reject: "Return rejected", receive: "Item received and buyer refunded" }[action]);
    setBusyId(null);
  };

  return (
    <div>
      <PageHeader title="Returns" description="Every return request across the marketplace. Receiving an approved return refunds the buyer automatically." />
      <Tabs className="mb-4" tabs={STATUSES} value={status} onChange={setStatus} />
      {isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data.length ? (
        <EmptyState title="No returns here" description={status === "requested" ? "No return requests are waiting for a decision." : undefined} />
      ) : (
        <>
          {data.length >= 300 && <p className="mb-3 text-xs text-gray-500">Showing the 300 most recent returns.</p>}
          <div className={cn("grid gap-4 transition-opacity lg:grid-cols-2", isFetching && "opacity-70")}>
            {data.map((rr) => (
              <ReturnCard key={rr._id} rr={rr} onAction={onAction} busy={busyId === rr._id} />
            ))}
          </div>
        </>
      )}
      {dialog}
    </div>
  );
}
