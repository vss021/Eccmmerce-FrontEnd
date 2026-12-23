import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FiDownload, FiX } from "react-icons/fi";
import { qs, useAdminOrdersQuery } from "../../api/admin.js";
import { downloadFile } from "../../api/base.js";
import { SearchInput, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { Button, ErrorState, Field, Input, PageHeader, Pagination, Select, Skeleton, StatusBadge, Table } from "../../components/ui/index.jsx";
import { cn, dateTime, money, titleCase } from "../../lib/format.js";

const ORDER_STATUSES = ["pending_payment", "confirmed", "processing", "shipped", "delivered", "completed", "cancelled", "payment_failed"];
const PAYMENTS = { online: "Online", cod: "Cash on delivery", wallet: "Wallet" };

/** "YYYY-MM-DD" (local) -> ISO at the start / inclusive end of that local day. */
const dayStart = (d) => (d ? new Date(`${d}T00:00:00`).toISOString() : undefined);
const dayEnd = (d) => (d ? new Date(`${d}T23:59:59.999`).toISOString() : undefined);

export default function AdminOrders() {
  const navigate = useNavigate();
  const [status, setStatus] = useParamState("status", "");
  const [payment, setPayment] = useParamState("payment", "");
  const [from, setFrom] = useParamState("from", "");
  const [to, setTo] = useParamState("to", "");
  const [q, setQ] = useParamState("q", "");
  const [page, setPage] = useParamState("page", 1);
  const [exporting, setExporting] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const filters = { status, payment, q, from: dayStart(from), to: dayEnd(to) };
  const { data, isLoading, isFetching, isError, error, refetch } = useAdminOrdersQuery({ ...filters, page, limit: 20 });
  const hasFilters = Boolean(status || payment || from || to || q);
  const badRange = from && to && from > to;

  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadFile(`/admin/orders-export.csv${qs(filters)}`, `orders-${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success("Export downloaded");
    } catch (e) {
      toast.error(e.message || "Export failed");
    } finally {
      setExporting(false);
    }
  };

  const clear = () => {
    navigate({ search: "" }, { replace: true });
    setResetKey((k) => k + 1);
  };

  const columns = [
    {
      key: "orderNumber",
      header: "Order",
      render: (o) => (
        <Link to={`/admin/orders/${o._id}`} onClick={(e) => e.stopPropagation()} className="whitespace-nowrap font-mono text-sm font-medium text-gray-900 hover:text-green-700 hover:underline">
          {o.orderNumber}
        </Link>
      ),
    },
    { key: "createdAt", header: "Placed", className: "whitespace-nowrap", render: (o) => dateTime(o.createdAt) },
    {
      key: "customer",
      header: "Customer",
      render: (o) => (
        <div className="min-w-[10rem]">
          <p className="text-gray-900">{o.user?.fullName || o.shippingAddress?.fullName || "—"}</p>
          <p className="text-xs text-gray-500">{o.user?.email}</p>
        </div>
      ),
    },
    { key: "items", header: "Items", className: "tabular-nums", render: (o) => o.items?.reduce((s, i) => s + i.qty, 0) ?? 0 },
    { key: "total", header: "Total", className: "whitespace-nowrap text-right tabular-nums font-medium", render: (o) => money(o.pricing?.total) },
    {
      key: "payment",
      header: "Payment",
      render: (o) => (
        <div className="flex flex-col items-start gap-1">
          <span className="whitespace-nowrap text-xs text-gray-600">{PAYMENTS[o.payment?.method] || titleCase(o.payment?.method || "")}</span>
          <StatusBadge status={o.payment?.status} />
        </div>
      ),
    },
    { key: "status", header: "Status", render: (o) => <StatusBadge status={o.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Orders"
        description={data ? `${data.meta.total.toLocaleString("en-IN")} order${data.meta.total === 1 ? "" : "s"}${hasFilters ? " match these filters" : ""}` : "Every order on the marketplace."}
        actions={
          <Button variant="outline" onClick={exportCsv} loading={exporting} disabled={badRange}>
            <FiDownload aria-hidden /> Export CSV
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))_auto] lg:items-end">
        <div className="space-y-1">
          <span className="block text-sm font-medium text-gray-700" aria-hidden>
            Search
          </span>
          <SearchInput key={resetKey} value={q} onChange={setQ} placeholder="Order no., customer name or email" label="Search orders" />
        </div>
        <Field label="Status">
          {(a) => (
            <Select {...a} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {titleCase(s)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Payment">
          {(a) => (
            <Select {...a} value={payment} onChange={(e) => setPayment(e.target.value)}>
              <option value="">All methods</option>
              {Object.entries(PAYMENTS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="From">{(a) => <Input {...a} type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />}</Field>
        <Field label="To" error={badRange ? "End date is before start date" : undefined}>
          {(a) => <Input {...a} type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />}
        </Field>
        {hasFilters && (
          <Button variant="ghost" onClick={clear} className="lg:mb-0">
            <FiX aria-hidden /> Clear
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-96" />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <div className={cn("space-y-4 transition-opacity", isFetching && "opacity-60")}>
          <Table columns={columns} rows={data.items} empty={hasFilters ? "No orders match these filters" : "No orders yet"} onRowClick={(o) => navigate(`/admin/orders/${o._id}`)} />
          <Pagination page={data.meta.page} pages={data.meta.pages} onChange={setPage} />
        </div>
      )}
    </div>
  );
}
