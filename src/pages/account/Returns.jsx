import { Link } from "react-router-dom";
import { FiChevronRight, FiRotateCcw } from "react-icons/fi";
import { Button, Card, EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge } from "../../components/ui/index.jsx";
import { useMyReturnsQuery } from "../../api/shop.js";
import { date, money, titleCase } from "../../lib/format.js";
import Seo from "../../lib/seo.jsx";

const REASONS = {
  damaged: "Item arrived damaged",
  defective: "Defective item",
  wrong_item: "Wrong item received",
  not_as_described: "Not as described",
  size_issue: "Size or fit issue",
  changed_mind: "Changed my mind",
  other: "Other",
};

const STEPS = ["requested", "approved", "picked_up", "refunded"];

function Progress({ status }) {
  if (status === "rejected") return null;
  const idx = STEPS.indexOf(status);
  return (
    <ol className="mt-3 flex items-center gap-1" aria-label="Return progress">
      {STEPS.map((s, i) => (
        <li key={s} className="flex flex-1 flex-col gap-1">
          <span className={`h-1.5 rounded-full ${i <= idx ? "bg-green-600" : "bg-gray-200"}`} aria-hidden />
          <span className={`text-[10px] sm:text-xs ${i <= idx ? "font-medium text-gray-800" : "text-gray-400"}`}>
            {titleCase(s)}
            {i === idx && <span className="sr-only"> (current)</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function Returns() {
  const { data: returns = [], isLoading, isError, error, refetch } = useMyReturnsQuery();

  return (
    <div>
      <Seo title="My returns" noindex />
      <PageHeader title="Returns & refunds" description="Track the status of items you've sent back." />
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <Card key={i} className="space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </Card>
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : returns.length === 0 ? (
        <EmptyState
          icon={FiRotateCcw}
          title="No returns"
          description="You can request a return for delivered items from the order details page."
          action={<Button to="/account/orders" variant="outline">Go to my orders</Button>}
        />
      ) : (
        <ul className="space-y-3">
          {returns.map((r) => {
            const order = r.order && typeof r.order === "object" ? r.order : null;
            const item = order?.items?.find((i) => String(i._id) === String(r.item));
            const orderId = order?._id || r.order;
            return (
              <li key={r._id}>
                <Card>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-sm font-semibold text-gray-900">{item?.name || "Order item"}</p>
                      <p className="text-xs text-gray-500">
                        {order?.orderNumber ? `Order ${order.orderNumber} · ` : ""}Requested {date(r.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-gray-500">Reason</dt>
                      <dd className="text-gray-800">{REASONS[r.reason] || titleCase(r.reason)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-gray-500">Refund</dt>
                      <dd className="font-medium text-gray-900">{money(r.refundAmount)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-gray-500">Refund to</dt>
                      <dd className="text-gray-800">{r.refundTo === "wallet" ? "Wallet" : "Original payment"}</dd>
                    </div>
                  </dl>
                  <Progress status={r.status} />
                  {r.status === "rejected" && (
                    <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                      This return was not approved{r.history?.at(-1)?.note ? `: ${r.history.at(-1).note}` : "."} Need help?{" "}
                      <Link to="/contact" className="font-medium underline">
                        Contact support
                      </Link>
                    </p>
                  )}
                  {orderId && (
                    <Link to={`/account/orders/${orderId}`} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-green-700 hover:underline">
                      View order <FiChevronRight aria-hidden />
                    </Link>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
