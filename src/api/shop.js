import { baseApi, unwrap, unwrapWithMeta } from "./base.js";

const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  return s.toString() ? `?${s}` : "";
};

/**
 * Cart response shape:
 * { items, couponCode, lines:[{key, productId, variantId, name, slug, sku, image, attributes, qty, unitPrice, mrp, lineTotal, discount}],
 *   issues:[{key, type, message, available}], coupon:{code, discount, error?}, pricing:{subtotal, mrpTotal, discount, shipping, codFee, tax, total},
 *   walletUsed, payable, freeShippingRemaining }
 * Note: `items[]._id` is the cart line id used for PATCH/DELETE; match items to lines by `${product}:${variant}` === line.key.
 */
export const shopApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    // ---- cart ----
    cart: b.query({ query: () => "/cart", transformResponse: unwrap, providesTags: ["Cart"] }),
    addToCart: b.mutation({
      query: (body) => ({ url: "/cart/items", method: "POST", body }), // { productId, variantId, qty }
      transformResponse: unwrap,
      async onQueryStarted(_a, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(shopApi.util.upsertQueryData("cart", undefined, data));
        } catch {
          /* caller shows error */
        }
      },
    }),
    updateCartItem: b.mutation({
      query: ({ itemId, qty }) => ({ url: `/cart/items/${itemId}`, method: "PATCH", body: { qty } }),
      transformResponse: unwrap,
      async onQueryStarted(_a, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled.catch(() => ({}));
        if (data) dispatch(shopApi.util.upsertQueryData("cart", undefined, data));
      },
    }),
    removeCartItem: b.mutation({
      query: (itemId) => ({ url: `/cart/items/${itemId}`, method: "DELETE" }),
      transformResponse: unwrap,
      async onQueryStarted(_a, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled.catch(() => ({}));
        if (data) dispatch(shopApi.util.upsertQueryData("cart", undefined, data));
      },
    }),
    clearCart: b.mutation({ query: () => ({ url: "/cart", method: "DELETE" }), invalidatesTags: ["Cart"] }),
    applyCoupon: b.mutation({ query: (code) => ({ url: "/cart/coupon", method: "POST", body: { code } }), invalidatesTags: ["Cart"] }),
    removeCoupon: b.mutation({ query: () => ({ url: "/cart/coupon", method: "DELETE" }), invalidatesTags: ["Cart"] }),
    quote: b.mutation({ query: (body) => ({ url: "/checkout/quote", method: "POST", body }), transformResponse: unwrap }),

    // ---- wishlist ----
    wishlist: b.query({ query: () => "/wishlist", transformResponse: unwrap, providesTags: ["Wishlist"] }),
    wishlistIds: b.query({ query: () => "/wishlist/ids", transformResponse: (r) => r.data.map(String), providesTags: ["Wishlist"] }),
    toggleWishlist: b.mutation({ query: (productId) => ({ url: `/wishlist/${productId}`, method: "POST" }), transformResponse: unwrap, invalidatesTags: ["Wishlist"] }),

    // ---- addresses ----
    addresses: b.query({ query: () => "/addresses", transformResponse: unwrap, providesTags: ["Addresses"] }),
    addAddress: b.mutation({ query: (body) => ({ url: "/addresses", method: "POST", body }), transformResponse: unwrap, invalidatesTags: ["Addresses"] }),
    updateAddress: b.mutation({ query: ({ id, ...body }) => ({ url: `/addresses/${id}`, method: "PUT", body }), invalidatesTags: ["Addresses"] }),
    deleteAddress: b.mutation({ query: (id) => ({ url: `/addresses/${id}`, method: "DELETE" }), invalidatesTags: ["Addresses"] }),

    // ---- orders & payments ----
    placeOrder: b.mutation({
      query: (body) => ({ url: "/orders", method: "POST", body }), // { addressId, paymentMethod: online|cod, couponCode?, useWallet?, notes?, gift? }
      transformResponse: unwrap,
      invalidatesTags: ["Cart", "Orders", "Wallet"],
    }),
    orders: b.query({ query: (params) => `/orders${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: ["Orders"] }),
    order: b.query({ query: (id) => `/orders/${id}`, transformResponse: unwrap, providesTags: (_r, _e, id) => [{ type: "Order", id }] }),
    cancelOrder: b.mutation({
      query: ({ id, ...body }) => ({ url: `/orders/${id}/cancel`, method: "POST", body }), // { itemIds?, reason? }
      invalidatesTags: (_r, _e, a) => [{ type: "Order", id: a.id }, "Orders", "Wallet"],
    }),
    initiatePayment: b.mutation({ query: (orderId) => ({ url: `/payments/${orderId}/initiate`, method: "POST" }), transformResponse: unwrap }),
    verifyPayment: b.mutation({
      query: ({ orderId, ...body }) => ({ url: `/payments/${orderId}/verify`, method: "POST", body }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, a) => [{ type: "Order", id: a.orderId }, "Orders"],
    }),
    paymentFailed: b.mutation({ query: ({ orderId, reason }) => ({ url: `/payments/${orderId}/failed`, method: "POST", body: { reason } }) }),
    mockComplete: b.mutation({ query: ({ orderId, outcome }) => ({ url: `/payments/${orderId}/mock-complete`, method: "POST", body: { outcome } }), transformResponse: unwrap }),

    // ---- returns, wallet, notifications, support, privacy ----
    createReturn: b.mutation({ query: (body) => ({ url: "/returns", method: "POST", body }), invalidatesTags: ["Returns", "Order", "Orders"] }),
    myReturns: b.query({ query: () => "/returns", transformResponse: unwrap, providesTags: ["Returns"] }),
    wallet: b.query({ query: (params) => `/wallet${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: ["Wallet"] }),
    notifications: b.query({ query: () => "/notifications", transformResponse: unwrap, providesTags: ["Notifications"] }),
    markNotificationsRead: b.mutation({ query: (ids) => ({ url: "/notifications/read", method: "POST", body: { ids } }), invalidatesTags: ["Notifications"] }),
    myTickets: b.query({ query: () => "/support/tickets", transformResponse: unwrap, providesTags: ["Tickets"] }),
    deleteAccount: b.mutation({ query: () => ({ url: "/users/me", method: "DELETE", body: { confirm: "DELETE" } }) }),
  }),
});

export const {
  useCartQuery,
  useAddToCartMutation,
  useUpdateCartItemMutation,
  useRemoveCartItemMutation,
  useClearCartMutation,
  useApplyCouponMutation,
  useRemoveCouponMutation,
  useQuoteMutation,
  useWishlistQuery,
  useWishlistIdsQuery,
  useToggleWishlistMutation,
  useAddressesQuery,
  useAddAddressMutation,
  useUpdateAddressMutation,
  useDeleteAddressMutation,
  usePlaceOrderMutation,
  useOrdersQuery,
  useOrderQuery,
  useCancelOrderMutation,
  useInitiatePaymentMutation,
  useVerifyPaymentMutation,
  usePaymentFailedMutation,
  useMockCompleteMutation,
  useCreateReturnMutation,
  useMyReturnsQuery,
  useWalletQuery,
  useNotificationsQuery,
  useMarkNotificationsReadMutation,
  useMyTicketsQuery,
  useDeleteAccountMutation,
} = shopApi;
