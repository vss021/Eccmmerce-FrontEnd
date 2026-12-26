import { Link } from "react-router-dom";
import { FiCheckCircle, FiClock, FiCreditCard, FiInfo } from "react-icons/fi";
import { useSellerEarningsQuery } from "../../api/seller.js";
import { Badge, ErrorState, PageHeader, Pagination, Skeleton, StatusBadge, Table } from "../../components/ui/index.jsx";
import { StatTile } from "../../components/charts/index.jsx";
import { useParamState } from "../../components/layout/DashboardLayout.jsx";
import { cn, date, dateTime, money, titleCase } from "../../lib/format.js";

const TYPE_TONE = { sale: "green", commission: "amber", refund: "red", payout: "blue", adjustment: "indigo" };
const LEDGER_STATUS_TONE = { pending: "amber", available: "blue", paid: "green" };

const signed = (n) => (n < 0 ? `−${money(-n)}` : money(n));

export default function SellerEarnings() {
  const [page, setPage] = useParamState("page", 1);
  const { data, isLoading, isFetching, isError, error, refetch } = useSellerEarningsQuery({ page, limit: 20 });

  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const b = data?.balances;
  const ledgerCols = [
    { key: "createdAt", header: "Date", className: "whitespace-nowrap", render: (e) => dateTime(e.createdAt) },
    { key: "type", header: "Type", render: (e) => <Badge tone={TYPE_TONE[e.type]}>{titleCase(e.type)}</Badge> },
    {
      key: "order",
      header: "Order",
      render: (e) =>
        e.order ? (
          <Link to={`/seller/orders/${e.order}`} className="text-green-700 hover:underline">
            View order
          </Link>
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
    { key: "note", header: "Details", className: "min-w-[12rem]", render: (e) => e.note || <span className="text-gray-400">—</span> },
    {
      key: "amount",
      header: "Amount",
      className: "text-right whitespace-nowrap",
      render: (e) => <span className={cn("font-medium tabular-nums", e.amount < 0 ? "text-red-600" : "text-gray-900")}>{signed(e.amount)}</span>,
    },
    { key: "status", header: "Status", render: (e) => <Badge tone={LEDGER_STATUS_TONE[e.status]}>{titleCase(e.status)}</Badge> },
    {
      key: "availableAt",
      header: "Available from",
      className: "whitespace-nowrap",
      render: (e) => (e.status === "pending" && e.availableAt ? date(e.availableAt) : <span className="text-gray-400">—</span>),
    },
  ];

  const payoutCols = [
    { key: "paidAt", header: "Date", className: "whitespace-nowrap", render: (p) => date(p.paidAt || p.createdAt) },
    { key: "amount", header: "Amount", className: "text-right whitespace-nowrap", render: (p) => <span className="font-medium tabular-nums text-gray-900">{money(p.amount)}</span> },
    { key: "reference", header: "Bank reference", render: (p) => <span className="font-mono text-xs">{p.reference || "—"}</span> },
    { key: "entryCount", header: "Entries", className: "text-right", render: (p) => <span className="tabular-nums">{p.entryCount ?? "—"}</span> },
    { key: "status", header: "Status", render: (p) => <StatusBadge status={p.status} /> },
    { key: "note", header: "Note", render: (p) => p.note || <span className="text-gray-400">—</span> },
  ];

  return (
    <div>
      <PageHeader title="Earnings" description="Your balances, every ledger entry and payouts to your bank account." />

      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <StatTile loading={isLoading} label="Pending" value={money(b?.pending)} icon={FiClock} hint="Sales still inside the buyer's return window. They become available once it closes." />
        <StatTile loading={isLoading} label="Available for payout" value={money(b?.available)} icon={FiCreditCard} hint="Settled to your bank account in the next payout cycle." />
        <StatTile loading={isLoading} label="Paid out" value={money(b?.paidOut)} icon={FiCheckCircle} hint="Total transferred to your bank so far." />
      </div>

      <p className="mt-4 flex gap-2 text-xs text-gray-500">
        <FiInfo className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        Each delivered item adds a sale and a commission (marketplace fee) entry. Refunds for returns are deducted from your balance.
      </p>

      <section className="mt-8" aria-labelledby="ledger-h">
        <h2 id="ledger-h" className="mb-3 text-lg font-semibold text-gray-900">
          Ledger
        </h2>
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : (
          <div className={isFetching ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <Table columns={ledgerCols} rows={data.ledger} empty="No ledger entries yet — they appear when your items are delivered." />
            <Pagination page={data.meta?.page || page} pages={data.meta?.pages} onChange={setPage} className="mt-4" />
          </div>
        )}
      </section>

      <section className="mt-10" aria-labelledby="payouts-h">
        <h2 id="payouts-h" className="mb-3 text-lg font-semibold text-gray-900">
          Payouts
        </h2>
        {isLoading ? <Skeleton className="h-32 rounded-xl" /> : <Table columns={payoutCols} rows={data.payouts} empty="No payouts yet" />}
      </section>
    </div>
  );
}
