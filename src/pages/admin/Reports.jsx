import { Fragment, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { FiDownload } from "react-icons/fi";
import { qs, useAdminGstReportQuery } from "../../api/admin.js";
import { downloadFile } from "../../api/base.js";
import { Button, Card, EmptyState, ErrorState, Field, Input, PageHeader, Skeleton } from "../../components/ui/index.jsx";
import { StatGrid, StatTile, num } from "../../components/charts/index.jsx";
import { cn, money } from "../../lib/format.js";

const ymd = (d) => {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
/** Local date strings -> ISO bounds (start of `from`, end of `to`, inclusive). */
const bounds = (from, to) => ({
  from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
  to: to ? new Date(`${to}T23:59:59.999`).toISOString() : undefined,
});

export default function Reports() {
  const [range, setRange] = useState(() => {
    const now = new Date();
    return { from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), to: ymd(now) };
  });
  const [exporting, setExporting] = useState(false);
  const invalid = range.from && range.to && range.from > range.to;
  const params = useMemo(() => bounds(range.from, range.to), [range]);
  const { data = [], isLoading, isError, error, refetch, isFetching } = useAdminGstReportQuery(params, { skip: Boolean(invalid) });

  const groups = useMemo(() => {
    const by = new Map();
    for (const r of data) {
      const k = r.state || "Unknown";
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(r);
    }
    return [...by.entries()].map(([state, rows]) => ({
      state,
      rows,
      taxable: rows.reduce((s, r) => s + r.taxable, 0),
      tax: rows.reduce((s, r) => s + r.tax, 0),
      items: rows.reduce((s, r) => s + r.items, 0),
    }));
  }, [data]);
  const totals = groups.reduce((t, g) => ({ taxable: t.taxable + g.taxable, tax: t.tax + g.tax, items: t.items + g.items }), { taxable: 0, tax: 0, items: 0 });
  const byRate = useMemo(() => {
    const m = new Map();
    for (const r of data) {
      const cur = m.get(r.rate) || { rate: r.rate, taxable: 0, tax: 0 };
      cur.taxable += r.taxable;
      cur.tax += r.tax;
      m.set(r.rate, cur);
    }
    return [...m.values()].sort((a, b) => a.rate - b.rate);
  }, [data]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadFile(`/admin/orders-export.csv${qs(params)}`, `orders-${range.from || "start"}-to-${range.to || "today"}.csv`);
      toast.success("Orders export downloaded");
    } catch (e) {
      toast.error(e.message || "Export failed");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="GST collected on paid orders (cancelled and refunded items excluded), by shipping state and rate."
        actions={
          <Button variant="outline" onClick={exportCsv} loading={exporting} disabled={Boolean(invalid)}>
            <FiDownload className="h-4 w-4" aria-hidden /> Export orders CSV
          </Button>
        }
      />

      <div className="flex flex-wrap items-end gap-3">
        <Field label="From" className="w-44">
          {(a) => <Input {...a} type="date" value={range.from} max={range.to || undefined} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />}
        </Field>
        <Field label="To" className="w-44" error={invalid ? "End date must be on or after the start" : undefined}>
          {(a) => <Input {...a} type="date" value={range.to} min={range.from || undefined} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />}
        </Field>
      </div>

      <StatGrid className="lg:grid-cols-3">
        <StatTile label="Taxable value" value={money(totals.taxable)} loading={isLoading} />
        <StatTile label="GST collected" value={money(totals.tax)} loading={isLoading} />
        <StatTile label="Units sold" value={num(totals.items)} loading={isLoading} className="col-span-2 lg:col-span-1" />
      </StatGrid>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data.length ? (
        <EmptyState title="No taxable sales in this period" description="Try a wider date range." />
      ) : (
        <div className={cn("grid gap-6 transition-opacity lg:grid-cols-3", isFetching && "opacity-70")}>
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white lg:col-span-2">
            <table className="min-w-full text-sm">
              <caption className="sr-only">GST summary by state and rate</caption>
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-left font-semibold">State</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-semibold">GST rate</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-semibold">Units</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-semibold">Taxable value</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-semibold">Tax</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {groups.map((g) => (
                  <Fragment key={g.state}>
                    {g.rows.map((r, i) => (
                      <tr key={`${g.state}-${r.rate}`} className="border-t border-gray-100">
                        {i === 0 ? (
                          <th scope="rowgroup" rowSpan={g.rows.length} className="px-4 py-2 text-left align-top font-medium text-gray-900">
                            {g.state}
                          </th>
                        ) : null}
                        <td className="px-4 py-2 text-right">{r.rate}%</td>
                        <td className="px-4 py-2 text-right">{num(r.items)}</td>
                        <td className="px-4 py-2 text-right">{money(r.taxable)}</td>
                        <td className="px-4 py-2 text-right">{money(r.tax)}</td>
                      </tr>
                    ))}
                    {g.rows.length > 1 && (
                      <tr className="border-t border-gray-100 bg-gray-50/60 text-gray-700">
                        <td className="px-4 py-1.5 text-xs text-gray-500">{g.state} subtotal</td>
                        <td />
                        <td className="px-4 py-1.5 text-right">{num(g.items)}</td>
                        <td className="px-4 py-1.5 text-right">{money(g.taxable)}</td>
                        <td className="px-4 py-1.5 text-right">{money(g.tax)}</td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-gray-200 bg-gray-50 font-semibold text-gray-900 tabular-nums">
                <tr>
                  <th scope="row" className="px-4 py-2.5 text-left">Total</th>
                  <td />
                  <td className="px-4 py-2.5 text-right">{num(totals.items)}</td>
                  <td className="px-4 py-2.5 text-right">{money(totals.taxable)}</td>
                  <td className="px-4 py-2.5 text-right">{money(totals.tax)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <Card>
            <h2 className="mb-3 text-base font-semibold text-gray-900">By GST rate</h2>
            <table className="w-full text-sm tabular-nums">
              <caption className="sr-only">Totals by GST rate</caption>
              <thead className="text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th scope="col" className="py-1.5 text-left font-semibold">Rate</th>
                  <th scope="col" className="py-1.5 text-right font-semibold">Taxable</th>
                  <th scope="col" className="py-1.5 text-right font-semibold">Tax</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {byRate.map((r) => (
                  <tr key={r.rate}>
                    <th scope="row" className="py-1.5 text-left font-medium">{r.rate}%</th>
                    <td className="py-1.5 text-right">{money(r.taxable)}</td>
                    <td className="py-1.5 text-right">{money(r.tax)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-xs text-gray-500">
              Tax is the GST included in selling prices. For intra-state supplies split it equally into CGST and SGST; inter-state supplies are IGST. Confirm figures with your accountant before filing.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
