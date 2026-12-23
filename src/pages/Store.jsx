import { useState } from "react";
import { useParams } from "react-router-dom";
import { FiCalendar, FiPackage, FiShoppingBag, FiMail } from "react-icons/fi";
import { useProductsQuery, useStoreQuery } from "../api/catalog.js";
import { Button, EmptyState, ErrorState, Img, Pagination, Rating, Select, Skeleton } from "../components/ui/index.jsx";
import { ProductGrid } from "../components/product/ProductCard.jsx";
import Seo from "../lib/seo.jsx";
import { cn, date } from "../lib/format.js";

const SORTS = [
  { value: "", label: "Recommended" },
  { value: "popular", label: "Popularity" },
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Customer rating" },
  { value: "discount", label: "Discount" },
];
const PAGE_SIZE = 20;

function StoreHeader({ store }) {
  return (
    <header className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="relative h-28 bg-gradient-to-r from-green-600 to-emerald-500 sm:h-44">
        {store.banner ? (
          <Img src={store.banner} alt="" w={1600} loading="eager" className="h-full w-full object-cover" />
        ) : null}
      </div>
      <div className="flex flex-col gap-4 px-4 pb-5 sm:flex-row sm:items-end sm:px-6">
        <div className="-mt-10 h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow sm:-mt-12 sm:h-24 sm:w-24">
          {store.logo ? (
            <Img src={store.logo} alt={`${store.storeName} logo`} w={200} loading="eager" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-green-50 text-green-700"><FiShoppingBag className="h-8 w-8" aria-hidden /></span>
          )}
        </div>
        <div className="min-w-0 flex-1 sm:pb-1">
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">{store.storeName}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
            {store.rating?.count > 0 ? <Rating value={store.rating.avg} count={store.rating.count} /> : <span className="text-gray-500">No ratings yet</span>}
            <span className="inline-flex items-center gap-1"><FiPackage aria-hidden /> {store.productCount?.toLocaleString("en-IN") ?? 0} products</span>
            {store.createdAt && <span className="inline-flex items-center gap-1"><FiCalendar aria-hidden /> Selling since {date(store.createdAt, { month: "short", year: "numeric" })}</span>}
            {store.supportEmail && (
              <a href={`mailto:${store.supportEmail}`} className="inline-flex items-center gap-1 hover:text-green-700"><FiMail aria-hidden /> Contact seller</a>
            )}
          </div>
        </div>
      </div>
      {store.description && <p className="border-t border-gray-100 px-4 py-4 text-sm leading-6 text-gray-700 sm:px-6">{store.description}</p>}
    </header>
  );
}

export default function Store() {
  const { slug } = useParams();
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const storeQ = useStoreQuery(slug);
  const notFound = storeQ.error?.status === 404;
  const productsQ = useProductsQuery({ store: slug, sort: sort || undefined, page, limit: PAGE_SIZE }, { skip: notFound || !storeQ.data });
  const store = storeQ.data;
  const items = productsQ.data?.items || [];
  const meta = productsQ.data?.meta;

  if (notFound) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <Seo title="Store not found" noindex />
        <EmptyState icon={FiShoppingBag} title="This store isn't available" description="The seller may have closed their store or changed its address." action={<Button to="/">Continue shopping</Button>} />
      </div>
    );
  }
  if (storeQ.error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <ErrorState error={storeQ.error} onRetry={storeQ.refetch} title="We couldn't load this store" />
      </div>
    );
  }

  const changePage = (p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-4 sm:py-6">
      {store && (
        <Seo
          title={`${store.storeName} — Official store`}
          description={(store.description || `Shop products from ${store.storeName} on ShopSphere.`).slice(0, 160)}
          image={store.logo}
          canonical={`/store/${store.slug}`}
        />
      )}
      {storeQ.isLoading ? (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <Skeleton className="h-28 rounded-none sm:h-44" />
          <div className="flex items-end gap-4 px-4 pb-5 sm:px-6">
            <Skeleton className="-mt-10 h-20 w-20 rounded-2xl" />
            <div className="flex-1 space-y-2"><Skeleton className="h-6 w-48" /><Skeleton className="h-4 w-64" /></div>
          </div>
        </div>
      ) : (
        store && <StoreHeader store={store} />
      )}

      <section aria-labelledby="store-products">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="store-products" className="text-lg font-bold text-gray-900">
            All products {meta?.total != null && <span className="text-sm font-normal text-gray-500">({meta.total.toLocaleString("en-IN")})</span>}
          </h2>
          <div className="flex items-center gap-2">
            <label htmlFor="store-sort" className="text-sm text-gray-600">Sort by</label>
            <Select
              id="store-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="w-auto min-w-44"
            >
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </Select>
          </div>
        </div>
        {productsQ.isError ? (
          <ErrorState error={productsQ.error} onRetry={productsQ.refetch} title="We couldn't load products" />
        ) : !productsQ.isLoading && !storeQ.isLoading && !items.length ? (
          <EmptyState icon={FiPackage} title="No products yet" description="This seller hasn't listed any products. Check back soon." />
        ) : (
          <div className={cn("transition-opacity", productsQ.isFetching && !productsQ.isLoading && "opacity-60")}>
            <ProductGrid products={items} loading={productsQ.isLoading || storeQ.isLoading} count={10} />
          </div>
        )}
        <Pagination page={page} pages={meta?.pages} onChange={changePage} className="mt-8" />
      </section>
    </div>
  );
}
