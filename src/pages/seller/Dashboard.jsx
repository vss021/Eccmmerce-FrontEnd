import { useMemo } from "react";
import { Link } from "react-router-dom";
import { FiAlertTriangle, FiBox, FiDollarSign, FiPackage, FiPlusCircle, FiRotateCcw, FiShoppingBag, FiStar, FiTruck } from "react-icons/fi";
import { useSellerAnalyticsQuery } from "../../api/seller.js";
import { Button, Card, ErrorState, PageHeader, Skeleton } from "../../components/ui/index.jsx";
import { BarList, ChartCard, RangeSelect, StatGrid, StatTile, TimeSeriesChart, fillDays, num } from "../../components/charts/index.jsx";
import { useParamState } from "../../components/layout/DashboardLayout.jsx";
import { money } from "../../lib/format.js";

const RANGES = [7, 30, 90];

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <StatGrid>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </StatGrid>
      <Skeleton className="h-72 rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}

export default function SellerDashboard() {
  const [rawDays, setDays] = useParamState("days", 7);
  const days = RANGES.includes(rawDays) ? rawDays : 7;
  const { data, isLoading, isFetching, isError, error, refetch } = useSellerAnalyticsQuery(days);

  const series = useMemo(() => fillDays(data?.daily || [], days, ["revenue", "orders", "units"]), [data, days]);
  const t = data?.totals;
  const dim = isFetching && !isLoading;
  const period = `last ${days} days`;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="How your store is doing at a glance."
        actions={
          <>
            <Button variant="outline" to="/seller/orders">
              <FiShoppingBag aria-hidden /> Orders
            </Button>
            <Button to="/seller/products/new">
              <FiPlusCircle aria-hidden /> Add product
            </Button>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <RangeSelect value={days} onChange={setDays} options={RANGES} />
        {dim && <span className="text-xs text-gray-500" role="status">Updating…</span>}
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <div className="space-y-6">
          {data.pendingFulfilment > 0 && (
            <div role="status" className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-sm">
                <FiTruck className="h-5 w-5 shrink-0" aria-hidden />
                <span>
                  <strong>{num(data.pendingFulfilment)}</strong> order{data.pendingFulfilment === 1 ? "" : "s"} waiting to be packed or shipped.
                </span>
              </p>
              <Button size="sm" variant="warning" to="/seller/orders?status=confirmed">
                Fulfil now
              </Button>
            </div>
          )}

          <StatGrid className={dim ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <StatTile label="Revenue" value={money(t.revenue)} hint={`Net of coupons, ${period}`} icon={FiDollarSign} />
            <StatTile label="Orders" value={num(t.orders)} hint={`${num(t.units)} units sold`} icon={FiShoppingBag} />
            <StatTile
              label="Return rate"
              value={`${t.returnRate}%`}
              hint={`${num(t.returns)} return${t.returns === 1 ? "" : "s"} requested`}
              icon={FiRotateCcw}
              tone={t.returnRate >= 10 ? "warn" : undefined}
              to="/seller/returns"
            />
            <StatTile
              label="Store rating"
              value={data.rating?.count ? `${Number(data.rating.avg).toFixed(1)} / 5` : "—"}
              hint={data.rating?.count ? `${num(data.rating.count)} ratings` : "No ratings yet"}
              icon={FiStar}
              to="/seller/reviews"
            />
          </StatGrid>

          <ChartCard title="Revenue by day" subtitle={`Your items in paid orders, ${period} (cancelled items excluded)`}>
            <TimeSeriesChart
              data={series}
              yKey="revenue"
              label="Revenue"
              dim={dim}
              extra={(r) => `${num(r.orders)} order${r.orders === 1 ? "" : "s"} · ${num(r.units)} unit${r.units === 1 ? "" : "s"}`}
            />
          </ChartCard>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title="Top products" subtitle={`By revenue, ${period}`}>
              <BarList
                dim={dim}
                valueLabel="Revenue"
                empty="No sales in this period yet"
                items={(data.topProducts || []).map((p) => ({ key: p._id, label: p.name, value: p.revenue, hint: `${num(p.units)} sold`, to: `/seller/products/${p._id}` }))}
              />
            </ChartCard>

            <ChartCard
              title="Low stock"
              subtitle="Live products with 5 or fewer units left"
              actions={
                <Link to="/seller/products?lowStock=true" className="text-sm font-medium text-green-700 hover:underline">
                  View all
                </Link>
              }
            >
              {data.lowStock?.length ? (
                <ul className="divide-y divide-gray-100">
                  {data.lowStock.map((p) => (
                    <li key={p._id} className="py-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <Link to={`/seller/products/${p._id}`} className="min-w-0 truncate text-sm font-medium text-gray-900 hover:text-green-700 hover:underline">
                          {p.name}
                        </Link>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${p.totalStock === 0 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>
                          {p.totalStock === 0 ? "Out of stock" : `${p.totalStock} left`}
                        </span>
                      </div>
                      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
                        {p.variants?.map((v) => (
                          <span key={v.sku} className={v.stock === 0 ? "text-red-600" : undefined}>
                            {v.sku}: <span className="tabular-nums">{v.stock}</span>
                          </span>
                        ))}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="flex items-center gap-2 py-6 text-sm text-gray-500">
                  <FiBox className="h-4 w-4" aria-hidden /> All live products are well stocked.
                </p>
              )}
            </ChartCard>
          </div>

          <section aria-labelledby="balances-h">
            <div className="mb-3 flex items-end justify-between gap-3">
              <h2 id="balances-h" className="text-base font-semibold text-gray-900">
                Balances
              </h2>
              <Link to="/seller/earnings" className="text-sm font-medium text-green-700 hover:underline">
                Earnings & payouts
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
              <StatTile label="Pending" value={money(data.balances?.pending)} hint="Released after the return window" icon={FiAlertTriangle} to="/seller/earnings" />
              <StatTile label="Available for payout" value={money(data.balances?.available)} hint="Paid out in the next cycle" icon={FiPackage} to="/seller/earnings" />
              <StatTile label="Paid out" value={money(data.balances?.paidOut)} hint="All time" icon={FiDollarSign} to="/seller/earnings" />
            </div>
          </section>

          {!t.orders && !data.topProducts?.length && (
            <Card className="text-center">
              <p className="text-sm text-gray-600">
                No sales yet in the {period}. Make sure your products are{" "}
                <Link to="/seller/products?status=published" className="font-medium text-green-700 hover:underline">
                  published
                </Link>{" "}
                and in stock.
              </p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
