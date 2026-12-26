import { Link, useSearchParams } from "react-router-dom";
import { FiChevronRight, FiPackage } from "react-icons/fi";
import { Button, Card, EmptyState, ErrorState, Img, PageHeader, Pagination, Skeleton, StatusBadge, Tabs } from "../../components/ui/index.jsx";
import { useOrdersQuery } from "../../api/shop.js";
import { date, money } from "../../lib/format.js";
import Seo from "../../lib/seo.jsx";

const TABS = [
  { value: "", label: "All" },
  { value: "pending_payment", label: "Awaiting payment" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];
const LIMIT = 10;

function OrderCard({ order }) {
  const items = order.items || [];
  const shown = items.slice(0, 4);
  const more = items.length - shown.length;
  const payPending = ["pending_payment", "payment_failed"].includes(order.status);
  return (
    <li>
      <Link to={`/account/orders/${order._id}`} className="block rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-gray-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-green-600 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-gray-900">Order {order.orderNumber}</p>
            <p className="text-xs text-gray-500">Placed on {date(order.createdAt)}</p>
          </div>
          <StatusBadge status={order.status} />
        </div>
        <div className="mt-4 flex items-center gap-2">
          {shown.map((it) => (
            <Img key={it._id} src={it.image} alt={it.name} w={120} className="h-14 w-14 rounded-lg border border-gray-100 object-cover" />
          ))}
          {more > 0 && <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-gray-100 text-sm font-medium text-gray-600">+{more}</span>}
          <div className="ml-2 hidden min-w-0 flex-1 sm:block">
            <p className="line-clamp-1 text-sm text-gray-800">{items[0]?.name}</p>
            {items.length > 1 && <p className="text-xs text-gray-500">and {items.length - 1} more item{items.length > 2 ? "s" : ""}</p>}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
          <p className="text-sm text-gray-600">
            Total <span className="font-semibold text-gray-900">{money(order.pricing?.total)}</span>
          </p>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-green-700">
            {payPending && order.payment?.method === "online" ? "Complete payment" : "View details"} <FiChevronRight aria-hidden />
          </span>
        </div>
      </Link>
    </li>
  );
}

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const { data, isLoading, isFetching, isError, error, refetch } = useOrdersQuery({ status: status || undefined, page, limit: LIMIT });
  const orders = data?.items || [];
  const meta = data?.meta;

  const set = (next) => {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    setParams(p, { replace: true });
  };

  return (
    <div>
      <Seo title="My orders" noindex />
      <PageHeader title="Orders" description="Track, return or buy things again." />
      <Tabs tabs={TABS} value={status} onChange={(v) => set({ status: v, page: null })} className="mb-5" />

      {isLoading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="space-y-3">
              <Skeleton className="h-4 w-1/3" />
              <div className="flex gap-2">
                <Skeleton className="h-14 w-14" />
                <Skeleton className="h-14 w-14" />
              </div>
              <Skeleton className="h-4 w-1/4" />
            </Card>
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={FiPackage}
          title={status ? "No orders with this status" : "No orders yet"}
          description={status ? "Try a different filter." : "When you place an order, it will show up here."}
          action={status ? <Button variant="outline" onClick={() => set({ status: null, page: null })}>Show all orders</Button> : <Button to="/">Start shopping</Button>}
        />
      ) : (
        <>
          <ul className={isFetching ? "space-y-3 opacity-60 transition-opacity" : "space-y-3"}>
            {orders.map((o) => (
              <OrderCard key={o._id} order={o} />
            ))}
          </ul>
          <Pagination
            className="mt-6"
            page={meta?.page || page}
            pages={meta?.pages}
            onChange={(p) => {
              set({ page: p > 1 ? p : null });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      )}
    </div>
  );
}
