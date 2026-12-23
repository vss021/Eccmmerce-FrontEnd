import { useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { FiFilter, FiX, FiChevronRight, FiSearch, FiStar } from "react-icons/fi";
import { useCategoryQuery, useFacetsQuery, useProductsQuery } from "../api/catalog.js";
import { Button, Checkbox, Drawer, EmptyState, ErrorState, Input, Pagination, Select, Skeleton } from "../components/ui/index.jsx";
import { ProductGrid } from "../components/product/ProductCard.jsx";
import Seo from "../lib/seo.jsx";
import { cn, money } from "../lib/format.js";

const PAGE_SIZE = 24;
const SORTS = [
  { value: "relevance", label: "Relevance" },
  { value: "popular", label: "Popularity" },
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Customer rating" },
  { value: "discount", label: "Discount" },
];
const RATINGS = [4, 3];
const DISCOUNTS = [10, 25, 40, 60];
const LIST_KEYS = ["brand", "size", "color"];

const splitList = (v) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);
const posInt = (v) => {
  if (v === null || v === undefined || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
};

/** Reads list mode + filters from the route and URL. URL is the single source of truth. */
function useListing() {
  const { slug } = useParams();
  const { pathname } = useLocation();
  const [sp, setSp] = useSearchParams();
  const mode = slug ? "category" : pathname.startsWith("/deals") ? "deals" : "search";
  const q = (sp.get("q") || "").trim();
  const defaultSort = mode === "deals" ? "discount" : q ? "relevance" : "";
  const sort = sp.get("sort") || defaultSort;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const discount = sp.get("discount") || (mode === "deals" ? "10" : "");

  const filters = {
    q: q || undefined,
    category: slug || undefined,
    brand: sp.get("brand") || undefined,
    minPrice: posInt(sp.get("minPrice")),
    maxPrice: posInt(sp.get("maxPrice")),
    rating: sp.get("rating") || undefined,
    discount: discount || undefined,
    inStock: sp.get("inStock") === "true" ? "true" : undefined,
    size: sp.get("size") || undefined,
    color: sp.get("color") || undefined,
  };
  // "relevance" only means something with a text query; let the API pick its default otherwise.
  const apiSort = sort === "relevance" && !q ? undefined : sort || undefined;

  /** Patch URL params; null/"" removes. Any change other than page resets to page 1. */
  const update = (patch, { replace = false } = {}) => {
    setSp(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length)) next.delete(k);
          else next.set(k, Array.isArray(v) ? v.join(",") : String(v));
        }
        if (!("page" in patch)) next.delete("page");
        return next;
      },
      { replace }
    );
  };
  const toggleInList = (key, value) => {
    const cur = splitList(sp.get(key));
    update({ [key]: cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value] });
  };
  const clearAll = () => {
    const keep = new URLSearchParams();
    if (q) keep.set("q", q);
    if (sp.get("sort")) keep.set("sort", sp.get("sort"));
    // On /deals the default discount still applies; clearing means "back to the base deals list".
    setSp(keep);
  };

  return { mode, slug, q, sort, apiSort, page, filters, sp, update, toggleInList, clearAll };
}

// ---------------------------------------------------------------- Filters
function FilterGroup({ title, children, className }) {
  return (
    <fieldset className={cn("border-b border-gray-100 py-4 first:pt-0 last:border-0", className)}>
      <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</legend>
      <div className="space-y-2">{children}</div>
    </fieldset>
  );
}

function PriceFilter({ minPaise, maxPaise, range, onApply }) {
  const [min, setMin] = useState(minPaise != null ? String(minPaise / 100) : "");
  const [max, setMax] = useState(maxPaise != null ? String(maxPaise / 100) : "");
  const [err, setErr] = useState("");
  const submit = (e) => {
    e.preventDefault();
    const lo = min === "" ? null : Number(min);
    const hi = max === "" ? null : Number(max);
    if ((lo != null && (!Number.isFinite(lo) || lo < 0)) || (hi != null && (!Number.isFinite(hi) || hi < 0))) return setErr("Enter valid amounts");
    if (lo != null && hi != null && lo > hi) return setErr("Min must be less than max");
    setErr("");
    onApply({ minPrice: lo == null ? null : Math.round(lo * 100), maxPrice: hi == null ? null : Math.round(hi * 100) });
  };
  return (
    <form onSubmit={submit} className="space-y-2" noValidate>
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="pf-min">Minimum price in rupees</label>
        <Input id="pf-min" inputMode="numeric" placeholder={range?.min ? `₹${Math.floor(range.min / 100)}` : "Min ₹"} value={min} onChange={(e) => setMin(e.target.value.replace(/[^\d.]/g, ""))} className="h-9" />
        <span className="text-gray-400" aria-hidden>–</span>
        <label className="sr-only" htmlFor="pf-max">Maximum price in rupees</label>
        <Input id="pf-max" inputMode="numeric" placeholder={range?.max ? `₹${Math.ceil(range.max / 100)}` : "Max ₹"} value={max} onChange={(e) => setMax(e.target.value.replace(/[^\d.]/g, ""))} className="h-9" />
        <Button type="submit" size="sm" variant="outline" className="h-9 shrink-0">Go</Button>
      </div>
      {err && <p role="alert" className="text-xs text-red-600">{err}</p>}
      {range?.max > 0 && <p className="text-xs text-gray-500">Range: {money(range.min)} – {money(range.max)}</p>}
    </form>
  );
}

function FiltersPanel({ listing, facets, facetsLoading }) {
  const { filters, update, toggleInList, mode } = listing;
  const brands = splitList(filters.brand);
  const sizes = splitList(filters.size);
  const colors = splitList(filters.color);
  // Keep selected values visible even if the current facet set no longer contains them.
  const brandOpts = [...new Set([...brands, ...(facets?.brands || []).map((b) => b.name)])].map((n) => ({ name: n, count: facets?.brands?.find((b) => b.name === n)?.count }));
  const sizeOpts = [...new Set([...(facets?.sizes || []), ...sizes])];
  const colorOpts = [...new Set([...(facets?.colors || []), ...colors])];

  if (facetsLoading && !facets) {
    return (
      <div className="space-y-4" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <FilterGroup title="Price">
        <PriceFilter key={`${filters.minPrice ?? ""}-${filters.maxPrice ?? ""}`} minPaise={filters.minPrice} maxPaise={filters.maxPrice} range={facets?.price} onApply={update} />
      </FilterGroup>

      {brandOpts.length > 0 && (
        <FilterGroup title="Brand">
          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {brandOpts.map((b) => (
              <Checkbox
                key={b.name}
                className="flex w-full"
                checked={brands.includes(b.name)}
                onChange={() => toggleInList("brand", b.name)}
                label={
                  <span className="flex flex-1 justify-between gap-2">
                    <span className="truncate">{b.name}</span>
                    {b.count != null && <span className="text-xs text-gray-400">{b.count}</span>}
                  </span>
                }
              />
            ))}
          </div>
        </FilterGroup>
      )}

      <FilterGroup title="Customer rating">
        {RATINGS.map((r) => (
          <label key={r} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
            <input type="radio" name="rating" className="h-4 w-4 accent-green-600" checked={filters.rating === String(r)} onChange={() => update({ rating: r })} />
            <span className="inline-flex items-center gap-1">
              {r} <FiStar className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden /> & above
            </span>
          </label>
        ))}
        {filters.rating && (
          <button type="button" onClick={() => update({ rating: null })} className="text-xs font-medium text-green-700 hover:underline">
            Clear rating
          </button>
        )}
      </FilterGroup>

      <FilterGroup title="Discount">
        {DISCOUNTS.map((d) => (
          <label key={d} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
            <input type="radio" name="discount" className="h-4 w-4 accent-green-600" checked={filters.discount === String(d)} onChange={() => update({ discount: d })} />
            {d}% or more
          </label>
        ))}
        {filters.discount && !(mode === "deals" && filters.discount === "10") && (
          <button type="button" onClick={() => update({ discount: null })} className="text-xs font-medium text-green-700 hover:underline">
            Clear discount
          </button>
        )}
      </FilterGroup>

      <FilterGroup title="Availability">
        <Checkbox label="In stock only" checked={filters.inStock === "true"} onChange={(e) => update({ inStock: e.target.checked ? "true" : null })} />
      </FilterGroup>

      {sizeOpts.length > 0 && (
        <FilterGroup title="Size">
          <div className="flex flex-wrap gap-2">
            {sizeOpts.map((s) => {
              const on = sizes.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleInList("size", s)}
                  className={cn("min-w-10 rounded-lg border px-2.5 py-1 text-sm", on ? "border-green-600 bg-green-50 font-medium text-green-800" : "border-gray-300 text-gray-700 hover:border-gray-400")}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </FilterGroup>
      )}

      {colorOpts.length > 0 && (
        <FilterGroup title="Colour">
          <div className="flex flex-wrap gap-2">
            {colorOpts.map((c) => {
              const on = colors.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleInList("color", c)}
                  className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm", on ? "border-green-600 bg-green-50 font-medium text-green-800" : "border-gray-300 text-gray-700 hover:border-gray-400")}
                >
                  <span className="h-3.5 w-3.5 rounded-full border border-gray-300" style={{ backgroundColor: c.toLowerCase() }} aria-hidden />
                  {c}
                </button>
              );
            })}
          </div>
        </FilterGroup>
      )}
    </div>
  );
}

function ActiveChips({ listing }) {
  const { filters, update, toggleInList, clearAll, mode } = listing;
  const chips = [];
  for (const key of LIST_KEYS) for (const v of splitList(filters[key])) chips.push({ id: `${key}:${v}`, label: v, onRemove: () => toggleInList(key, v) });
  if (filters.minPrice != null || filters.maxPrice != null) {
    const label = filters.minPrice != null && filters.maxPrice != null ? `${money(filters.minPrice)} – ${money(filters.maxPrice)}` : filters.minPrice != null ? `Over ${money(filters.minPrice)}` : `Under ${money(filters.maxPrice)}`;
    chips.push({ id: "price", label, onRemove: () => update({ minPrice: null, maxPrice: null }) });
  }
  if (filters.rating) chips.push({ id: "rating", label: `${filters.rating}★ & above`, onRemove: () => update({ rating: null }) });
  if (filters.discount && !(mode === "deals" && filters.discount === "10")) chips.push({ id: "discount", label: `${filters.discount}%+ off`, onRemove: () => update({ discount: null }) });
  if (filters.inStock) chips.push({ id: "stock", label: "In stock", onRemove: () => update({ inStock: null }) });
  if (!chips.length) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((c) => (
        <button key={c.id} type="button" onClick={c.onRemove} className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-medium text-green-800 hover:bg-green-100" aria-label={`Remove filter ${c.label}`}>
          {c.label} <FiX className="h-3 w-3" aria-hidden />
        </button>
      ))}
      <button type="button" onClick={clearAll} className="text-xs font-semibold text-gray-600 underline hover:text-gray-900">
        Clear all
      </button>
    </div>
  );
}

function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3 overflow-x-auto text-xs text-gray-500 sm:text-sm">
      <ol className="flex items-center gap-1 whitespace-nowrap">
        <li><Link to="/" className="hover:text-green-700">Home</Link></li>
        {items.map((b, i) => (
          <li key={b.to || b.name} className="flex items-center gap-1">
            <FiChevronRight className="h-3.5 w-3.5 text-gray-400" aria-hidden />
            {i === items.length - 1 ? (
              <span aria-current="page" className="font-medium text-gray-800">{b.name}</span>
            ) : (
              <Link to={b.to} className="hover:text-green-700">{b.name}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// ---------------------------------------------------------------- Page
export default function ProductList() {
  const listing = useListing();
  const { mode, slug, q, sort, apiSort, page, filters, update, clearAll } = listing;
  const [drawer, setDrawer] = useState(false);

  const cat = useCategoryQuery(slug, { skip: !slug });
  const catMissing = mode === "category" && cat.error?.status === 404;

  const productParams = { ...filters, sort: apiSort, page, limit: PAGE_SIZE };
  const products = useProductsQuery(productParams, { skip: catMissing });
  const facetsQ = useFacetsQuery(filters, { skip: catMissing });

  const items = products.data?.items || [];
  const meta = products.data?.meta;
  const total = meta?.total ?? 0;
  const hasFilters = Boolean(filters.brand || filters.size || filters.color || filters.minPrice != null || filters.maxPrice != null || filters.rating || filters.inStock || (filters.discount && !(mode === "deals" && filters.discount === "10")));

  const title = mode === "category" ? cat.data?.name || "Products" : mode === "deals" ? "Today's deals" : q ? `Results for “${q}”` : "All products";
  const seoTitle = mode === "category" ? cat.data?.name : mode === "deals" ? "Today's deals" : q ? `Search: ${q}` : "All products";
  const seoDesc =
    mode === "category"
      ? cat.data?.description || `Shop ${cat.data?.name || "products"} online at the best prices in India. Free delivery over ₹499, easy returns and cash on delivery.`
      : mode === "deals"
        ? "Today's best deals and discounts on fashion, electronics, home and more. Limited-time offers from verified sellers."
        : undefined;

  const crumbs =
    mode === "category"
      ? (cat.data?.breadcrumbs || []).map((b) => ({ name: b.name, to: `/category/${b.slug}` }))
      : mode === "deals"
        ? [{ name: "Deals" }]
        : [{ name: q ? `Search: ${q}` : "All products" }];

  const changePage = (p) => {
    update({ page: p > 1 ? p : null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (catMissing) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <Seo title="Category not found" noindex />
        <EmptyState icon={FiSearch} title="We couldn't find that category" description="It may have been renamed or removed. Try searching or browse our other categories." action={<Button to="/">Back to home</Button>} />
      </div>
    );
  }

  const from = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 sm:py-6">
      <Seo
        title={seoTitle}
        description={seoDesc}
        canonical={mode === "category" ? `/category/${slug}` : mode === "deals" ? "/deals" : undefined}
        noindex={mode === "search"}
        image={mode === "category" ? cat.data?.image : undefined}
      />
      {cat.isLoading ? <Skeleton className="mb-3 h-4 w-48" /> : <Breadcrumbs items={crumbs} />}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {mode === "category" && cat.isLoading ? <Skeleton className="h-7 w-56" /> : <h1 className="truncate text-xl font-bold text-gray-900 sm:text-2xl">{title}</h1>}
          <p className="mt-1 text-sm text-gray-500" aria-live="polite">
            {products.isLoading ? "Loading products…" : total ? `Showing ${from}–${to} of ${total.toLocaleString("en-IN")} products` : products.isError ? "" : "No products found"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="lg:hidden" onClick={() => setDrawer(true)} aria-haspopup="dialog">
            <FiFilter aria-hidden /> Filters{hasFilters ? " •" : ""}
          </Button>
          <label htmlFor="pl-sort" className="hidden text-sm text-gray-600 sm:block">Sort by</label>
          <Select id="pl-sort" value={sort || ""} onChange={(e) => update({ sort: e.target.value || null })} className="w-auto min-w-44" aria-label="Sort products">
            {!q && mode !== "deals" && <option value="">Recommended</option>}
            {SORTS.filter((s) => s.value !== "relevance" || q).map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </Select>
        </div>
      </div>

      {mode === "category" && cat.data?.children?.length > 0 && (
        <nav aria-label="Sub-categories" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {cat.data.children.map((c) => (
            <Link key={c._id} to={`/category/${c.slug}`} className="shrink-0 rounded-full border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:border-green-600 hover:text-green-700">
              {c.name}
            </Link>
          ))}
        </nav>
      )}

      <div className="flex gap-6">
        <aside className="hidden w-64 shrink-0 lg:block" aria-label="Filters">
          <div className="sticky top-36 max-h-[calc(100vh-10rem)] overflow-y-auto rounded-xl border border-gray-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-900">Filters</h2>
              {hasFilters && (
                <button type="button" onClick={clearAll} className="text-xs font-semibold text-green-700 hover:underline">
                  Clear all
                </button>
              )}
            </div>
            <FiltersPanel listing={listing} facets={facetsQ.data} facetsLoading={facetsQ.isLoading} />
          </div>
        </aside>

        <section className="min-w-0 flex-1" aria-label="Products">
          <ActiveChips listing={listing} />
          {products.isError ? (
            <ErrorState error={products.error} onRetry={products.refetch} title="We couldn't load products" />
          ) : !products.isLoading && !items.length ? (
            <EmptyState
              icon={FiSearch}
              title={q ? `No results for “${q}”` : "No products match"}
              description={hasFilters ? "Try removing some filters to see more products." : q ? "Check the spelling or try a more general term." : "Check back soon — new products are added every day."}
              action={hasFilters ? <Button onClick={clearAll}>Clear all filters</Button> : <Button to="/" variant="outline">Continue shopping</Button>}
            />
          ) : (
            <div className={cn("transition-opacity", products.isFetching && !products.isLoading && "opacity-60")} aria-busy={products.isFetching}>
              <ProductGrid products={items} loading={products.isLoading} count={12} className="lg:grid-cols-3 xl:grid-cols-4" />
            </div>
          )}
          <Pagination page={meta?.page || page} pages={meta?.pages} onChange={changePage} className="mt-8" />
        </section>
      </div>

      <Drawer open={drawer} onClose={() => setDrawer(false)} title="Filters">
        <div className="flex h-full flex-col">
          <div className="flex-1 p-4">
            <FiltersPanel listing={listing} facets={facetsQ.data} facetsLoading={facetsQ.isLoading} />
          </div>
          <div className="sticky bottom-0 flex gap-2 border-t border-gray-200 bg-white p-3">
            <Button variant="outline" className="flex-1" onClick={clearAll} disabled={!hasFilters}>Clear all</Button>
            <Button className="flex-1" onClick={() => setDrawer(false)}>
              {products.isFetching ? "Updating…" : `Show ${total.toLocaleString("en-IN")} results`}
            </Button>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
