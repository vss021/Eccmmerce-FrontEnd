import { Link } from "react-router-dom";
import { FiHeart } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { Img, Price, Rating, Skeleton, Button } from "../ui/index.jsx";
import { useAddToCart, useWishlist } from "../../features/hooks.js";
import { cn } from "../../lib/format.js";

/** Product card for grids and rails. `product` is a catalog "card" object from the API. */
export default function ProductCard({ product, className, showAdd = true }) {
  const { t } = useTranslation();
  const [add, { isLoading }] = useAddToCart();
  const wish = useWishlist();
  const active = product.variants?.filter((v) => v.isActive !== false) || [];
  const single = active.length === 1 ? active[0] : null;
  const cheapest = active.reduce((a, b) => (!a || b.price < a.price ? b : a), null);
  const out = product.totalStock === 0;
  const saved = wish.has(product._id);

  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:shadow-md", className)}>
      <Link to={`/product/${product.slug}`} className="relative block aspect-square overflow-hidden bg-gray-50">
        <Img src={product.images?.[0]?.url} alt={product.name} w={400} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        {product.discountPercent > 0 && <span className="absolute left-2 top-2 rounded-md bg-green-600 px-1.5 py-0.5 text-xs font-semibold text-white">{product.discountPercent}% off</span>}
        {out && <span className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-center text-xs font-medium text-white">{t("out_of_stock")}</span>}
      </Link>
      <button
        type="button"
        onClick={() => wish.toggle(product._id)}
        aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
        aria-pressed={saved}
        className="absolute right-2 top-2 rounded-full bg-white/90 p-2 shadow-sm hover:bg-white"
      >
        <FiHeart className={cn("h-4 w-4", saved ? "fill-red-500 text-red-500" : "text-gray-600")} />
      </button>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        {product.brand && <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{product.brand}</p>}
        <Link to={`/product/${product.slug}`} className="line-clamp-2 text-sm font-medium text-gray-900 hover:text-green-700">
          {product.name}
        </Link>
        <Rating value={product.rating?.avg} count={product.rating?.count} />
        <Price price={cheapest?.price ?? product.priceMin} mrp={cheapest?.mrp ?? product.mrpMax} size="sm" className="mt-auto" />
        {showAdd &&
          (single ? (
            <Button size="sm" variant="outline" className="mt-2" disabled={out} loading={isLoading} onClick={() => add(product, single)}>
              {out ? t("out_of_stock") : t("add_to_cart")}
            </Button>
          ) : (
            <Button size="sm" variant="outline" className="mt-2" to={`/product/${product.slug}`}>
              Choose options
            </Button>
          ))}
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <Skeleton className="aspect-square rounded-none" />
      <div className="space-y-2 p-3">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  );
}

export function ProductGrid({ products, loading, count = 8, className }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5", className)}>
      {loading ? Array.from({ length: count }, (_, i) => <ProductCardSkeleton key={i} />) : products?.map((p) => <ProductCard key={p._id} product={p} />)}
    </div>
  );
}

/** Horizontal scroll rail (no carousel lib needed; snap scrolling + native swipe). */
export function ProductRail({ products, loading }) {
  return (
    <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 [scrollbar-width:thin]">
      {(loading ? Array.from({ length: 6 }) : products || []).map((p, i) => (
        <div key={p?._id || i} className="w-40 shrink-0 snap-start sm:w-48">
          {loading ? <ProductCardSkeleton /> : <ProductCard product={p} />}
        </div>
      ))}
    </div>
  );
}
