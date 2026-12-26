import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useMeQuery } from "../api/auth.js";
import { useAddToCartMutation, useCartQuery, useToggleWishlistMutation, useWishlistIdsQuery } from "../api/shop.js";
import { errMsg } from "../api/base.js";
import { ROLES, hasRole } from "../routes/roles.js";
import { guestAdd } from "./guestCart.js";
import { useNavigate, useLocation } from "react-router-dom";

/** Current user (null for guests). `ready` is false until the first /auth/me resolves. */
export function useAuth() {
  const { data, error, isLoading, isFetching, isUninitialized } = useMeQuery();
  // RTK Query keeps the last good `data` after a failed refetch, so a 401 has to clear the user here.
  const user = error?.status === 401 ? null : (data ?? null);
  return {
    user,
    ready: !isLoading && !isUninitialized,
    refreshing: isFetching,
    isAdmin: hasRole(user, ROLES.ADMIN),
    isSeller: hasRole(user, ROLES.SELLER),
  };
}

/** Number of items in the cart (server cart when signed in, guest cart otherwise). */
export function useCartCount() {
  const { user } = useAuth();
  const { data } = useCartQuery(undefined, { skip: !user });
  const guestItems = useSelector((s) => s.guestCart.items);
  if (user) return (data?.items || []).reduce((s, i) => s + i.qty, 0);
  return guestItems.reduce((s, i) => s + i.qty, 0);
}

/**
 * Returns add(product, variant, qty) that works for guests and signed-in users.
 * `product` must include _id, name, slug, images; `variant` must include _id, price, mrp, attributes.
 */
export function useAddToCart() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const [addRemote, state] = useAddToCartMutation();
  const add = useCallback(
    async (product, variant, qty = 1, { silent } = {}) => {
      if (!variant) {
        toast.error("Please choose an option first");
        return false;
      }
      if (!user) {
        dispatch(
          guestAdd({
            product: String(product._id),
            variant: String(variant._id),
            qty,
            snapshot: {
              name: product.name,
              slug: product.slug,
              image: variant.images?.[0]?.url || product.images?.[0]?.url,
              price: variant.price,
              mrp: variant.mrp,
              attributes: variant.attributes,
            },
          })
        );
        if (!silent) toast.success("Added to cart");
        return true;
      }
      try {
        await addRemote({ productId: product._id, variantId: variant._id, qty }).unwrap();
        if (!silent) toast.success("Added to cart");
        return true;
      } catch (e) {
        toast.error(errMsg(e));
        return false;
      }
    },
    [user, dispatch, addRemote]
  );
  return [add, state];
}

/** Wishlist membership + toggle. Guests are sent to sign in. */
export function useWishlist() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: ids = [] } = useWishlistIdsQuery(undefined, { skip: !user });
  const [toggleRemote, { isLoading }] = useToggleWishlistMutation();
  const has = useCallback((id) => ids.includes(String(id)), [ids]);
  const toggle = useCallback(
    async (id) => {
      if (!user) {
        toast.info("Sign in to save items to your wishlist");
        navigate(`/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`);
        return;
      }
      try {
        const r = await toggleRemote(id).unwrap();
        toast.success(r.wishlisted ? "Saved to wishlist" : "Removed from wishlist");
      } catch (e) {
        toast.error(errMsg(e));
      }
    },
    [user, toggleRemote, navigate, location]
  );
  return { has, toggle, isLoading, count: ids.length };
}
