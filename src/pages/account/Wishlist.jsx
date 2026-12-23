import { FiHeart } from "react-icons/fi";
import { Button, EmptyState, ErrorState, PageHeader } from "../../components/ui/index.jsx";
import { ProductGrid } from "../../components/product/ProductCard.jsx";
import { useWishlistQuery } from "../../api/shop.js";
import Seo from "../../lib/seo.jsx";

export default function Wishlist() {
  const { data = [], isLoading, isError, error, refetch } = useWishlistQuery();
  const products = data.map((i) => i.product).filter(Boolean);

  return (
    <div>
      <Seo title="My wishlist" noindex />
      <PageHeader title="Wishlist" description={products.length ? `${products.length} saved item${products.length === 1 ? "" : "s"}` : "Save items you love and buy them later."} />
      {isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !isLoading && products.length === 0 ? (
        <EmptyState icon={FiHeart} title="Your wishlist is empty" description="Tap the heart on any product to save it here." action={<Button to="/">Discover products</Button>} />
      ) : (
        <ProductGrid products={products} loading={isLoading} count={6} className="lg:grid-cols-3 xl:grid-cols-4" />
      )}
    </div>
  );
}
