import { useMemo, useState } from "react";
import { FiAlertCircle, FiBox, FiCheckCircle, FiMessageSquare, FiPackage, FiRotateCcw, FiShoppingBag, FiTruck, FiUsers } from "react-icons/fi";
import { useAdminStatsQuery } from "../../api/admin.js";
import { BarList, ChartCard, RangeSelect, SegmentedBar, StatGrid, StatTile, TimeSeriesChart, fillDays, num } from "../../components/charts/index.jsx";
import { ErrorState, PageHeader, Skeleton } from "../../components/ui/index.jsx";
import { cn, money, titleCase } from "../../lib/format.js";

const PAY_LABELS = { online: "Online", cod: "Cash on delivery", wallet: "Wallet" };

const QUEUES = [
  { key: "pendingSellers", label: "Seller applications", to: "/admin/sellers?status=pending", icon: FiUsers },
  { key: "pendingProducts", label: "Products to review", to: "/admin/products?status=pending_review", icon: FiBox },
  { key: "openReturns", label: "Open returns", to: "/admin/returns?status=requested", icon: FiRotateCcw },
  { key: "openTickets", label: "Open tickets", to: "/admin/tickets?status=open", icon: FiMessageSquare },
  { key: "toFulfil", label: "Orders to fulfil", to: "/admin/orders?status=confirmed", icon: FiTruck },
];

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-72" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [days, setDays] = useState(30);
  const { data, isLoading, isFetching, isError, error, refetch } = useAdminStatsQuery(days);
  const daily = useMemo(() => fillDays(data?.daily, days, ["revenue", "orders"]), [data?.daily, days]);
  const dim = isFetching && !isLoading;
  const k = data?.kpis;
  const q = data?.queues || {};
  const queueTotal = QUEUES.reduce((s, x) => s + (q[x.key] || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Marketplace performance and work that needs attention." />

      <div className="flex flex-wrap items-center gap-3">
        <RangeSelect value={days} onChange={setDays} />
        <span className="text-xs text-gray-500">Sales figures count paid and fulfilled orders in the selected period.</span>
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          <section aria-labelledby="kpi-h">
            <h2 id="kpi-h" className="sr-only">
              Key metrics
            </h2>
            <StatGrid className={cn("transition-opacity", dim && "opacity-60")}>
              <StatTile label="GMV" value={money(k.gmv)} icon={FiShoppingBag} hint={`Last ${days} days`} />
              <StatTile label="Orders" value={num(k.orders)} icon={FiPackage} />
              <StatTile label="Average order value" value={money(k.aov)} />
              <StatTile label="Discounts given" value={money(k.discount)} />
              <StatTile label="New users" value={num(k.newUsers)} icon={FiUsers} hint={`${num(k.totalUsers)} active in total`} />
              <StatTile label="Active sellers" value={num(k.activeSellers)} to="/admin/sellers?status=approved" />
              <StatTile label="Live products" value={num(k.liveProducts)} to="/admin/products?status=published" />
              <StatTile label="Out of stock" value={num(k.outOfStock)} tone={k.outOfStock ? "warn" : undefined} icon={k.outOfStock ? FiAlertCircle : undefined} hint="Published, zero stock" />
            </StatGrid>
          </section>

          <section aria-labelledby="queue-h">
            <div className="mb-3 flex items-center gap-2">
              <h2 id="queue-h" className="text-base font-semibold text-gray-900">
                Work queues
              </h2>
              {queueTotal === 0 && (
                <span className="inline-flex items-center gap-1 text-xs text-green-700">
                  <FiCheckCircle className="h-3.5 w-3.5" aria-hidden /> All clear
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {QUEUES.map((x) => {
                const n = q[x.key] || 0;
                return (
                  <StatTile
                    key={x.key}
                    label={x.label}
                    value={num(n)}
                    icon={x.icon}
                    to={x.to}
                    tone={n ? "warn" : undefined}
                    className={n ? "border-amber-300 bg-amber-50" : undefined}
                    hint={n ? "Needs attention" : "Nothing pending"}
                  />
                );
              })}
            </div>
          </section>

          <ChartCard title="Revenue by day" subtitle={`GMV per day, last ${days} days · total ${money(k.gmv)}`}>
            <TimeSeriesChart data={daily} yKey="revenue" label="Revenue" dim={dim} extra={(r) => `${num(r.orders)} order${r.orders === 1 ? "" : "s"}`} />
          </ChartCard>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Orders by status" subtitle="All orders placed in the period">
              <BarList
                dim={dim}
                format={num}
                valueLabel="Orders"
                items={[...(data.statusBreakdown || [])].sort((a, b) => b.count - a.count).map((s) => ({ key: s.status, label: titleCase(s.status || "unknown"), value: s.count, to: `/admin/orders?status=${s.status}` }))}
              />
            </ChartCard>
            <ChartCard title="Payment methods" subtitle="Share of GMV by payment method">
              <SegmentedBar
                label="Payment methods"
                order={["online", "cod", "wallet"]}
                format={money}
                items={(data.paymentMethods || []).map((p) => ({ key: p.method, label: PAY_LABELS[p.method] || titleCase(p.method || "other"), value: p.amount, hint: `${num(p.count)} orders` }))}
              />
            </ChartCard>
            <ChartCard title="Top products" subtitle="By revenue">
              <BarList dim={dim} valueLabel="Revenue" items={(data.topProducts || []).map((p) => ({ key: p._id, label: p.name, value: p.revenue, hint: `${num(p.units)} sold` }))} />
            </ChartCard>
            <ChartCard title="Top categories" subtitle="By revenue">
              <BarList dim={dim} valueLabel="Revenue" items={(data.topCategories || []).map((c) => ({ key: c.name, label: c.name, value: c.revenue }))} />
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
