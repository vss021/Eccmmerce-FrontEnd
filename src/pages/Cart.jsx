import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FiAlertTriangle, FiHeart, FiLock, FiShield, FiShoppingCart, FiTrash2 } from "react-icons/fi";
import { Button, Card, EmptyState, ErrorState, Img, Price, QtyStepper, Skeleton } from "../components/ui/index.jsx";
import { useCartQuery, useRemoveCartItemMutation, useToggleWishlistMutation, useUpdateCartItemMutation } from "../api/shop.js";
import { useConfigQuery } from "../api/auth.js";
import { errMsg } from "../api/base.js";
import { useAuth, useWishlist } from "../features/hooks.js";
import { guestRemove, guestSetQty } from "../features/guestCart.js";
import { money, variantLabel } from "../lib/format.js";
import Seo from "../lib/seo.jsx";
import { CouponBox, FreeShippingMeter, PriceSummary } from "./checkout/CartParts.jsx";

function EmptyCart() {
  return (
    <EmptyState
      icon={FiShoppingCart}
      title="Your cart is empty"
      description="Looks like you haven't added anything yet. Explore today's deals and top categories."
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button to="/">Continue shopping</Button>
          <Button to="/deals" variant="outline">
            See today&apos;s deals
          </Button>
        </div>
      }
    />
  );
}

function TrustNote() {
  return (
    <p className="mt-4 flex items-center gap-2 text-xs text-gray-500">
      <FiShield className="h-4 w-4 shrink-0 text-gray-400" aria-hidden /> Safe and secure payments. Easy returns. 100% authentic products.
    </p>
  );
}

function LineItem({ image, name, slug, attributes, price, mrp, qty, maxQty = 10, onQty, onRemove, onSave, busy, children }) {
  const label = variantLabel(attributes);
  return (
    <li className="flex gap-3 py-4 sm:gap-4">
      <Link to={`/product/${slug}`} className="shrink-0">
        <Img src={image} alt={name} w={200} className="h-20 w-20 rounded-lg border border-gray-100 object-cover sm:h-24 sm:w-24" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link to={`/product/${slug}`} className="line-clamp-2 text-sm font-medium text-gray-900 hover:text-green-700">
          {name}
        </Link>
        {label && <p className="mt-0.5 text-xs text-gray-500">{label}</p>}
        <Price price={price} mrp={mrp} size="sm" className="mt-1" />
        {children}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <QtyStepper value={qty} min={1} max={maxQty} onChange={onQty} disabled={busy} />
          {onSave && (
            <button type="button" onClick={onSave} disabled={busy} className="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-green-700 disabled:opacity-50">
              <FiHeart className="h-4 w-4" aria-hidden /> Save for later
            </button>
          )}
          <button type="button" onClick={onRemove} disabled={busy} className="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-red-600 disabled:opacity-50" aria-label={`Remove ${name} from cart`}>
            <FiTrash2 className="h-4 w-4" aria-hidden /> Remove
          </button>
        </div>
      </div>
      <p className="hidden shrink-0 text-right text-sm font-semibold text-gray-900 sm:block">{money(price * qty)}</p>
    </li>
  );
}

// ------------------------------------------------------------------ signed-in cart
function ServerCart() {
  const { data: cart, isLoading, isError, error, refetch, isFetching } = useCartQuery();
  const { data: config } = useConfigQuery();
  const [update] = useUpdateCartItemMutation();
  const [remove] = useRemoveCartItemMutation();
  const wish = useWishlist();
  const [toggleWish] = useToggleWishlistMutation();
  const [busyId, setBusyId] = useState(null);

  const itemIdByKey = useMemo(() => new Map((cart?.items || []).map((i) => [`${i.product}:${i.variant}`, i])), [cart?.items]);

  if (isLoading) return <CartSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;
  if (!cart?.items?.length) return <EmptyCart />;

  const { lines = [], issues = [], pricing } = cart;
  const itemCount = lines.reduce((s, l) => s + l.qty, 0);

  const run = async (itemId, fn, okMsg) => {
    setBusyId(itemId);
    try {
      await fn();
      if (okMsg) toast.success(okMsg);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusyId(null);
    }
  };

  const setQty = (itemId, qty) => run(itemId, () => update({ itemId, qty }).unwrap());
  const removeItem = (itemId, name) => run(itemId, () => remove(itemId).unwrap(), name ? `Removed ${name} from your cart` : "Item removed from your cart");
  const saveForLater = (itemId, line) =>
    run(
      itemId,
      async () => {
        if (!wish.has(line.productId)) await toggleWish(line.productId).unwrap();
        await remove(itemId).unwrap();
      },
      "Moved to your wishlist"
    );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        {issues.length > 0 && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <FiAlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">Some items need your attention</p>
              <p>Remove or update the highlighted items to continue to checkout.</p>
            </div>
          </div>
        )}

        <Card className="sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">
              {itemCount} item{itemCount === 1 ? "" : "s"} in your cart
            </h2>
            {isFetching && <span className="text-xs text-gray-400">Updating…</span>}
          </div>

          {issues.length > 0 && (
            <ul className="mt-2 divide-y divide-gray-100">
              {issues.map((issue) => {
                const item = itemIdByKey.get(issue.key);
                if (!item) return null;
                const canReduce = issue.type === "insufficient_stock" && issue.available > 0;
                return (
                  <li key={issue.key} className="py-4">
                    <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3">
                      <FiAlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-red-800">
                          {issue.type === "unavailable" ? "An item in your cart is no longer available" : issue.message}
                        </p>
                        <p className="text-xs text-red-700">
                          {issue.type === "unavailable" ? issue.message : `You have ${item.qty} in your cart.`}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {canReduce && (
                            <Button size="sm" variant="outline" loading={busyId === item._id} onClick={() => setQty(item._id, issue.available)}>
                              Update to {issue.available}
                            </Button>
                          )}
                          <Button size="sm" variant="danger" disabled={busyId === item._id} onClick={() => removeItem(item._id)}>
                            <FiTrash2 aria-hidden /> Remove
                          </Button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <ul className="divide-y divide-gray-100">
            {lines.map((line) => {
              const item = itemIdByKey.get(line.key);
              if (!item) return null;
              return (
                <LineItem
                  key={line.key}
                  image={line.image}
                  name={line.name}
                  slug={line.slug}
                  attributes={line.attributes}
                  price={line.unitPrice}
                  mrp={line.mrp}
                  qty={line.qty}
                  busy={busyId === item._id}
                  onQty={(q) => setQty(item._id, q)}
                  onRemove={() => removeItem(item._id, line.name)}
                  onSave={() => saveForLater(item._id, line)}
                />
              );
            })}
          </ul>
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-36 lg:self-start">
        <CouponBox coupon={cart.coupon} />
        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Price details</h2>
          <FreeShippingMeter remaining={lines.length ? cart.freeShippingRemaining : null} threshold={config?.freeShippingThreshold} />
          <PriceSummary className="mt-3" pricing={pricing} couponCode={cart.coupon?.discount ? cart.coupon.code : null} itemCount={itemCount} />
          <Button to={issues.length || !lines.length ? undefined : "/checkout"} disabled={Boolean(issues.length) || !lines.length} size="lg" className="mt-4 w-full">
            <FiLock aria-hidden /> Proceed to checkout
          </Button>
          {issues.length > 0 && <p className="mt-2 text-center text-xs text-red-600">Resolve the items above to continue.</p>}
          <TrustNote />
        </Card>
      </aside>
    </div>
  );
}

// ------------------------------------------------------------------ guest cart
function GuestCart() {
  const items = useSelector((s) => s.guestCart.items);
  const dispatch = useDispatch();
  const { data: config } = useConfigQuery();
  if (!items.length) return <EmptyCart />;

  const subtotal = items.reduce((s, i) => s + (i.snapshot?.price || 0) * i.qty, 0);
  const mrpTotal = items.reduce((s, i) => s + Math.max(i.snapshot?.mrp || 0, i.snapshot?.price || 0) * i.qty, 0);
  const threshold = config?.freeShippingThreshold;
  const shipping = threshold != null && subtotal < threshold ? config?.shippingFee || 0 : 0;
  const itemCount = items.reduce((s, i) => s + i.qty, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <Card>
        <h2 className="text-base font-semibold text-gray-900">
          {itemCount} item{itemCount === 1 ? "" : "s"} in your cart
        </h2>
        <ul className="divide-y divide-gray-100">
          {items.map((i) => (
            <LineItem
              key={`${i.product}:${i.variant}`}
              image={i.snapshot?.image}
              name={i.snapshot?.name || "Product"}
              slug={i.snapshot?.slug}
              attributes={i.snapshot?.attributes}
              price={i.snapshot?.price || 0}
              mrp={i.snapshot?.mrp}
              qty={i.qty}
              onQty={(qty) => dispatch(guestSetQty({ product: i.product, variant: i.variant, qty }))}
              onRemove={() => {
                dispatch(guestRemove({ product: i.product, variant: i.variant }));
                toast.success("Item removed from your cart");
              }}
            />
          ))}
        </ul>
      </Card>
      <aside className="space-y-4 lg:sticky lg:top-36 lg:self-start">
        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Price details</h2>
          <FreeShippingMeter remaining={threshold != null ? Math.max(0, threshold - subtotal) : null} threshold={threshold} />
          <PriceSummary className="mt-3" pricing={{ subtotal, mrpTotal, discount: 0, shipping, codFee: 0, tax: 0, total: subtotal + shipping }} itemCount={itemCount} totalLabel="Estimated total" />
          <p className="mt-2 text-xs text-gray-500">Prices and availability are confirmed when you sign in. Apply coupons at checkout.</p>
          <Button to="/sign-in?next=/checkout" size="lg" className="mt-4 w-full">
            <FiLock aria-hidden /> Sign in to checkout
          </Button>
          <p className="mt-3 text-center text-sm text-gray-600">
            New here?{" "}
            <Link to="/sign-up?next=/checkout" className="font-semibold text-green-700 hover:underline">
              Create an account
            </Link>
          </p>
          <TrustNote />
        </Card>
      </aside>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]" aria-busy="true" aria-label="Loading cart">
      <Card className="space-y-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="h-24 w-24" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/4" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          </div>
        ))}
      </Card>
      <Card className="space-y-3">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-10 w-full" />
      </Card>
    </div>
  );
}

export default function Cart() {
  const { user, ready } = useAuth();
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      <Seo title="Your cart" noindex />
      <h1 className="mb-5 text-2xl font-bold text-gray-900">Shopping cart</h1>
      {!ready ? <CartSkeleton /> : user ? <ServerCart /> : <GuestCart />}
    </div>
  );
}
