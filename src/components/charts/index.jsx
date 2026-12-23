/*
 * Small hand-rolled, accessible SVG/HTML charts for the seller & admin dashboards.
 * Follows the dataviz method: one hue for a single series (no legend box; the card title names it),
 * thin marks (<=24px columns, 4px rounded data-end, square at the baseline, 2px surface gap),
 * hairline solid gridlines, hover + keyboard tooltip with a snapping crosshair, and a table view for every chart
 * so a tooltip never gates a value. Values are paise unless `format` says otherwise.
 * Palette (light only — the app has no dark theme): validated categorical slots 1–3
 * (#2a78d6, #eb6834, #1baf7a: adjacent CVD ΔE 9.2, normal-vision ΔE 27.6; aqua is <3:1 on the surface,
 * so every categorical chart prints its legend with values and ships a table view).
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { cn, money } from "../../lib/format.js";

export const SERIES = ["#2a78d6", "#eb6834", "#1baf7a"];
const INK = { primary: "#0b0b0b", secondary: "#52514e", muted: "#898781", grid: "#e1e0d9", axis: "#c3c2b7", surface: "#ffffff" };

const compactInr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact", maximumFractionDigits: 1 });
const compactNum = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
/** ₹ compact for axes / tiles (paise in). */
export const moneyCompact = (paise) => compactInr.format((paise || 0) / 100);
export const numCompact = (n) => compactNum.format(n || 0);
export const num = (n) => (n || 0).toLocaleString("en-IN");

const shortDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const longDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/**
 * The API only returns days that had sales; charts need a dense series.
 * Fills the last `days` UTC days (server buckets by UTC date) with zeros for missing keys.
 */
export function fillDays(rows = [], days = 30, keys = ["revenue"]) {
  const by = new Map(rows.map((r) => [r.date, r]));
  const out = [];
  const today = new Date();
  const base = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  for (let i = days - 1; i >= 0; i--) {
    const iso = new Date(base - i * 86400_000).toISOString().slice(0, 10);
    const r = by.get(iso);
    out.push({ date: iso, ...Object.fromEntries(keys.map((k) => [k, r?.[k] || 0])), ...(r || {}) });
  }
  return out;
}

/** "Nice" ticks from 0 to >= max. */
function niceTicks(max, count = 4) {
  if (!max || max <= 0) return [0, 1];
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || 10 * mag;
  const ticks = [];
  for (let v = 0; v <= max + step * 0.001; v += step) ticks.push(Math.round(v));
  if (ticks.at(-1) < max) ticks.push(ticks.at(-1) + step);
  return ticks;
}

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

// ---------------------------------------------------------------- layout bits
export function ChartCard({ title, subtitle, actions, children, className }) {
  return (
    <section className={cn("min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5", className)}>
      {(title || actions) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            {title && <h2 className="text-base font-semibold text-gray-900">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

/** Segmented control for a time range ("Last 7 / 30 / 90 days"). Sits in one filter row above the charts it scopes. */
export function RangeSelect({ value, onChange, options = [7, 30, 90], label = "Date range", className }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex rounded-lg border border-gray-300 bg-white p-0.5", className)}>
      {options.map((d) => (
        <button
          key={d}
          type="button"
          role="radio"
          aria-checked={value === d}
          onClick={() => onChange(d)}
          className={cn("h-8 rounded-md px-3 text-sm font-medium", value === d ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100")}
        >
          {d === 1 ? "Today" : `${d} days`}
        </button>
      ))}
    </div>
  );
}

/**
 * KPI tile. label (sentence case) · value (semibold, proportional figures) · optional hint / delta.
 * delta: { value: number (percent), goodWhenUp = true, period: "vs previous 30 days" }
 */
export function StatTile({ label, value, hint, icon: Icon, to, tone, delta, loading, className }) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-gray-500">{label}</p>
        {Icon && <Icon className={cn("h-4 w-4 shrink-0", tone === "warn" ? "text-amber-600" : tone === "bad" ? "text-red-600" : "text-gray-400")} aria-hidden />}
      </div>
      {loading ? <div className="mt-2 h-8 w-24 animate-pulse rounded bg-gray-200" /> : <p className="mt-1 text-2xl font-semibold tracking-tight text-gray-900">{value}</p>}
      {delta && Number.isFinite(delta.value) && (
        <p className={cn("mt-1 text-xs font-medium", (delta.value >= 0) === (delta.goodWhenUp ?? true) ? "text-green-700" : "text-red-700")}>
          <span aria-hidden>{delta.value >= 0 ? "▲" : "▼"}</span> {Math.abs(delta.value).toFixed(1)}% <span className="font-normal text-gray-500">{delta.period}</span>
        </p>
      )}
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </>
  );
  const cls = cn("block rounded-xl border border-gray-200 bg-white p-4 shadow-sm", to && "transition-colors hover:border-green-600 focus-visible:border-green-600", className);
  return to ? (
    <Link to={to} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export const StatGrid = ({ children, className }) => <div className={cn("grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4", className)}>{children}</div>;

/** Collapsible accessible table view for a chart's data. columns: [{ key, header, render?, align? }] */
export function ChartTable({ caption, columns, rows, summary = "View as table" }) {
  if (!rows?.length) return null;
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer select-none text-xs font-medium text-gray-500 hover:text-gray-800">{summary}</summary>
      <div className="mt-2 max-h-72 overflow-auto rounded-lg border border-gray-200">
        <table className="min-w-full text-xs">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 bg-gray-50">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn("px-3 py-2 font-semibold text-gray-600", c.align === "right" ? "text-right" : "text-left")}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 tabular-nums">
            {rows.map((r, i) => (
              <tr key={r.key ?? r.date ?? i}>
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-3 py-1.5 text-gray-700", c.align === "right" && "text-right")}>
                    {c.render ? c.render(r) : r[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

// ---------------------------------------------------------------- time series
/**
 * Single-series daily chart. Columns up to 45 points, area + 2px line beyond.
 * data: [{ date: "YYYY-MM-DD", [yKey]: number, ... }] (use fillDays first)
 * extra(row) -> secondary text in the tooltip (e.g. "3 orders · 5 units").
 */
export function TimeSeriesChart({ data = [], yKey = "revenue", label = "Revenue", format = money, axisFormat = moneyCompact, extra, height = 220, dim, type = "auto" }) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState(null);
  const tipId = useId();
  const m = { top: 12, right: 8, bottom: 26, left: 52 };
  const w = Math.max(0, width - m.left - m.right);
  const h = height - m.top - m.bottom;
  const n = data.length;
  const kind = type === "auto" ? (n > 45 ? "area" : "column") : type;
  const max = Math.max(0, ...data.map((d) => d[yKey] || 0));
  const ticks = useMemo(() => niceTicks(max), [max]);
  const top = ticks.at(-1) || 1;
  const band = n ? w / n : 0;
  const xc = (i) => (kind === "column" ? band * i + band / 2 : n > 1 ? (w * i) / (n - 1) : w / 2);
  const y = (v) => h - (v / top) * h;
  const barW = Math.max(1, Math.min(24, band - 2)); // 2px surface gap between neighbours
  const total = data.reduce((s, d) => s + (d[yKey] || 0), 0);

  const labelEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(w / 72))));

  const onPointer = (e) => {
    if (!n || !w) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left - m.left;
    const i = kind === "column" ? Math.floor(px / band) : Math.round((px / w) * (n - 1));
    setActive(Math.max(0, Math.min(n - 1, i)));
  };
  const onKey = (e) => {
    if (!n) return;
    const keys = { ArrowRight: 1, ArrowLeft: -1, Home: -Infinity, End: Infinity };
    if (!(e.key in keys)) return;
    e.preventDefault();
    setActive((a) => {
      if (keys[e.key] === -Infinity) return 0;
      if (keys[e.key] === Infinity) return n - 1;
      return Math.max(0, Math.min(n - 1, (a ?? (keys[e.key] > 0 ? -1 : n)) + keys[e.key]));
    });
  };

  const linePath = kind !== "column" && n ? data.map((d, i) => `${i ? "L" : "M"}${xc(i).toFixed(1)},${y(d[yKey] || 0).toFixed(1)}`).join("") : "";
  const areaPath = linePath ? `${linePath}L${xc(n - 1).toFixed(1)},${h}L${xc(0).toFixed(1)},${h}Z` : "";
  const a = active != null ? data[active] : null;
  const tipLeft = a ? Math.min(Math.max(m.left + xc(active), 80), Math.max(80, width - 80)) : 0;

  return (
    <div>
      <div
        ref={ref}
        className={cn("relative select-none rounded-md outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-green-600", dim && "opacity-60")}
        style={{ height }}
        tabIndex={0}
        role="group"
        aria-roledescription="chart"
        aria-label={`${label} by day, ${n} days, total ${format(total)}. Use left and right arrow keys to read each day.`}
        aria-describedby={a ? tipId : undefined}
        onPointerMove={onPointer}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
      >
        {width > 0 && (
          <svg width={width} height={height} aria-hidden className="block overflow-visible">
            <g transform={`translate(${m.left},${m.top})`}>
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={0} x2={w} y1={y(t)} y2={y(t)} stroke={t === 0 ? INK.axis : INK.grid} strokeWidth={1} shapeRendering="crispEdges" />
                  <text x={-8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={INK.muted} style={{ fontVariantNumeric: "tabular-nums" }}>
                    {axisFormat(t)}
                  </text>
                </g>
              ))}
              {kind === "column" &&
                data.map((d, i) => {
                  const v = d[yKey] || 0;
                  if (!v) return null;
                  const bh = Math.max(1, h - y(v));
                  const r = Math.min(4, barW / 2, bh);
                  const x0 = xc(i) - barW / 2;
                  const y0 = h - bh;
                  // 4px rounded data-end, square at the baseline
                  const path = `M${x0},${h}V${y0 + r}Q${x0},${y0} ${x0 + r},${y0}H${x0 + barW - r}Q${x0 + barW},${y0} ${x0 + barW},${y0 + r}V${h}Z`;
                  return <path key={d.date} d={path} fill={SERIES[0]} opacity={active == null || active === i ? 1 : 0.55} />;
                })}
              {kind !== "column" && (
                <>
                  <path d={areaPath} fill={SERIES[0]} fillOpacity={0.1} />
                  <path d={linePath} fill="none" stroke={SERIES[0]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                </>
              )}
              {a && (
                <>
                  <line x1={xc(active)} x2={xc(active)} y1={0} y2={h} stroke={INK.secondary} strokeWidth={1} shapeRendering="crispEdges" opacity={0.5} />
                  {kind !== "column" && <circle cx={xc(active)} cy={y(a[yKey] || 0)} r={4.5} fill={SERIES[0]} stroke={INK.surface} strokeWidth={2} />}
                </>
              )}
              {data.map((d, i) =>
                (n - 1 - i) % labelEvery === 0 ? (
                  <text key={d.date} x={xc(i)} y={h + 17} textAnchor={i === 0 && kind !== "column" ? "start" : i === n - 1 && kind !== "column" ? "end" : "middle"} fontSize={11} fill={INK.muted}>
                    {shortDate(d.date)}
                  </text>
                ) : null
              )}
            </g>
          </svg>
        )}
        {a && (
          <div
            id={tipId}
            role="status"
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs shadow-lg"
            style={{ left: tipLeft }}
          >
            <p className="flex items-center gap-2">
              <span className="inline-block h-0.5 w-3 rounded" style={{ background: SERIES[0] }} aria-hidden />
              <span className="text-sm font-semibold text-gray-900">{format(a[yKey] || 0)}</span>
              <span className="text-gray-500">{label}</span>
            </p>
            {extra && <p className="mt-0.5 text-gray-600">{extra(a)}</p>}
            <p className="mt-0.5 text-gray-500">{longDate(a.date)}</p>
          </div>
        )}
        {!max && width > 0 && <p className="absolute inset-x-0 top-1/3 text-center text-sm text-gray-500">No sales in this period yet</p>}
      </div>
      <ChartTable
        caption={`${label} by day`}
        rows={data.filter((d) => d[yKey])}
        columns={[
          { key: "date", header: "Date", render: (r) => longDate(r.date) },
          { key: yKey, header: label, align: "right", render: (r) => format(r[yKey]) },
          ...(extra ? [{ key: "extra", header: "Details", align: "right", render: extra }] : []),
        ]}
      />
    </div>
  );
}

// ---------------------------------------------------------------- ranked bars
/**
 * Horizontal ranked bars (single hue, value printed at the tip — never colour-only).
 * items: [{ key, label, value, to?, hint? }]
 */
export function BarList({ items = [], format = money, empty = "No data for this period", valueLabel = "Value", dim }) {
  const max = Math.max(0, ...items.map((i) => i.value || 0));
  if (!items.length) return <p className="py-6 text-center text-sm text-gray-500">{empty}</p>;
  return (
    <div className={cn("transition-opacity", dim && "opacity-60")}>
      <ul className="space-y-3">
        {items.map((it) => {
          const pct = max ? Math.max(1, ((it.value || 0) / max) * 100) : 0;
          const name = it.to ? (
            <Link to={it.to} className="truncate text-gray-800 hover:text-green-700 hover:underline">
              {it.label}
            </Link>
          ) : (
            <span className="truncate text-gray-800">{it.label}</span>
          );
          return (
            <li key={it.key ?? it.label} className="text-sm">
              <div className="mb-1 flex items-baseline justify-between gap-3">
                {name}
                <span className="shrink-0 font-medium tabular-nums text-gray-900">
                  {format(it.value)}
                  {it.hint && <span className="ml-1.5 text-xs font-normal text-gray-500">{it.hint}</span>}
                </span>
              </div>
              <div className="h-2 rounded-r bg-gray-100" aria-hidden>
                <div className="h-2 rounded-r" style={{ width: `${pct}%`, background: SERIES[0] }} />
              </div>
            </li>
          );
        })}
      </ul>
      <ChartTable
        caption={valueLabel}
        rows={items.map((i) => ({ ...i, key: i.key ?? i.label }))}
        columns={[
          { key: "label", header: "Name" },
          { key: "value", header: valueLabel, align: "right", render: (r) => format(r.value) },
          ...(items.some((i) => i.hint) ? [{ key: "hint", header: "Details", align: "right" }] : []),
        ]}
      />
    </div>
  );
}

// ---------------------------------------------------------------- part-to-whole
/**
 * Tall segmented bar (one whole, split into <= 3 parts; the rest folds into "Other").
 * Colour follows the entity: pass `order` (stable list of keys) so a part keeps its hue whatever its rank.
 * items: [{ key, label, value, hint? }]
 */
export function SegmentedBar({ items = [], order, format = (v) => num(v), label = "Share", empty = "No data for this period" }) {
  const keys = order || items.map((i) => i.key);
  const sorted = [...items].sort((a, b) => keys.indexOf(a.key) - keys.indexOf(b.key));
  const head = sorted.filter((i) => keys.indexOf(i.key) > -1 && keys.indexOf(i.key) < SERIES.length);
  const tail = sorted.filter((i) => !head.includes(i));
  const parts = [
    ...head.map((i) => ({ ...i, color: SERIES[keys.indexOf(i.key)] })),
    ...(tail.length ? [{ key: "__other", label: "Other", value: tail.reduce((s, i) => s + (i.value || 0), 0), color: INK.muted }] : []),
  ].filter((p) => p.value > 0);
  const total = parts.reduce((s, p) => s + p.value, 0);
  const [hover, setHover] = useState(null);
  if (!total) return <p className="py-6 text-center text-sm text-gray-500">{empty}</p>;
  const share = (v) => `${Math.round((v / total) * 100)}%`;
  return (
    <div>
      <div className="flex h-7 w-full gap-0.5" role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${format(p.value)} (${share(p.value)})`).join(", ")}`}>
        {parts.map((p) => (
          <div
            key={p.key}
            className="flex h-full min-w-0 items-center overflow-hidden rounded px-2 text-xs font-semibold text-white"
            style={{ flexGrow: p.value, flexBasis: 0, background: p.color, opacity: hover && hover !== p.key ? 0.6 : 1 }}
            title={`${p.label}: ${format(p.value)} (${share(p.value)})`}
            onPointerEnter={() => setHover(p.key)}
            onPointerLeave={() => setHover(null)}
          >
            {p.value / total >= 0.14 && <span className="whitespace-nowrap">{share(p.value)}</span>}
          </div>
        ))}
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {parts.map((p) => (
          <li key={p.key} className="flex items-center justify-between gap-3" onPointerEnter={() => setHover(p.key)} onPointerLeave={() => setHover(null)}>
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: p.color }} aria-hidden />
              <span className="truncate text-gray-700">{p.label}</span>
            </span>
            <span className="shrink-0 tabular-nums text-gray-900">
              {format(p.value)} <span className="text-xs text-gray-500">· {share(p.value)}</span>
              {p.hint && <span className="ml-1 text-xs text-gray-500">· {p.hint}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
