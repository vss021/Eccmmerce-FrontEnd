import { Link, useNavigate } from "react-router-dom";
import { useSellerOrdersQuery } from "../../api/seller.js";
import { Badge, ErrorState, PageHeader, Pagination, Skeleton, StatusBadge, Table, Tabs } from "../../components/ui/index.jsx";
import { SearchInput, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { dateTime, money, titleCase } from "../../lib/format.js";

const STATUSES = ["confirmed", "packed", "shipped", "out_for_delivery", "delivered", "return_requested", "cancelled"];
const TABS = [{ value: "", label: "All" }, ...STATUSES.map((s) => ({ value: s, label: titleCase(s) }))];

const payLabel = { cod: "Cash on delivery", online: "Online", wallet: "Wallet" };

export default function SellerOrders() {
  const navigate = useNavigate();
  const [status, setStatus] = useParamState("status", "");
  const [q, setQ] = useParamState("q", "");
  const [page, setPage] = useParamState("page", 1);
  const { data, isLoading, isFetching, isError, error, refetch } = useSellerOrdersQuery({ itemStatus: status, q, page, limit: 20 });

  const columns = [
    {
      key: "orderNumber",
      header: "Order",
      render: (o) => (
        <div>
          <Link to={`/seller/orders/${o._id}`} onClick={(e) => e.stopPropagation()} className="font-medium text-gray-900 hover:text-green-700 hover:underline">
            {o.orderNumber}
          </Link>
          <p className="text-xs text-gray-500">{dateTime(o.createdAt)}</p>
        </div>
      ),
    },
    {
      key: "items",
      header: "My items",
      className: "min-w-[16rem]",
      render: (o) => (
        <ul className="space-y-1">
          {o.items.slice(0, 3).map((i) => (
            <li key={i._id} className="flex flex-wrap items-center gap-2">
              <span className="max-w-[14rem] truncate text-gray-800">
                {i.qty} × {i.name}
              </span>
              <StatusBadge status={i.status} />
            </li>
          ))}
          {o.items.length > 3 && <li className="text-xs text-gray-500">+{o.items.length - 3} more</li>}
        </ul>
      ),
    },
    {
      key: "payment",
      header: "Payment",
      render: (o) => (
        <div className="space-y-1">
          <p className="whitespace-nowrap text-gray-800">{payLabel[o.payment?.method] || titleCase(o.payment?.method || "")}</p>
          <StatusBadge status={o.payment?.status} />
        </div>
      ),
    },
    { key: "sellerTotal", header: "My total", className: "text-right whitespace-nowrap", render: (o) => <span className="font-medium tabular-nums text-gray-900">{money(o.sellerTotal)}</span> },
    { key: "status", header: "Order status", render: (o) => <StatusBadge status={o.status} /> },
    {
      key: "gift",
      header: <span className="sr-only">Flags</span>,
      render: (o) => (o.gift?.wrap || o.gift?.message ? <Badge tone="indigo">Gift</Badge> : null),
    },
  ];

  return (
    <div>
      <PageHeader title="Orders" description="Orders that contain your items. Pack and ship confirmed items promptly to keep your rating high." />

      <Tabs tabs={TABS} value={status} onChange={setStatus} className="mb-4" />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Search by order number" label="Search orders by order number" className="sm:max-w-xs" />
        {data?.meta && (
          <p className="text-sm text-gray-500" role="status">
            {data.meta.total.toLocaleString("en-IN")} order{data.meta.total === 1 ? "" : "s"}
          </p>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2" aria-busy="true" aria-label="Loading orders">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <div className={isFetching ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <Table
            columns={columns}
            rows={data.items}
            onRowClick={(o) => navigate(`/seller/orders/${o._id}`)}
            empty={q ? `No orders match “${q}”` : status ? `No orders with ${titleCase(status).toLowerCase()} items` : "No orders yet"}
          />
          <p className="mt-2 text-xs text-gray-500">Tip: select a row to open the order and update fulfilment.</p>
          <Pagination page={data.meta?.page || page} pages={data.meta?.pages} onChange={setPage} className="mt-6" />
        </div>
      )}
    </div>
  );
}
