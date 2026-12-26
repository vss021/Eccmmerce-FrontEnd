import { baseApi, unwrap, unwrapWithMeta } from "./base.js";

const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  return s.toString() ? `?${s}` : "";
};

/**
 * Seller hub endpoints (/api/v1/seller/*) + the AI listing helper.
 * Queries unwrap the envelope (`data`, or `{ items, meta }` for paginated lists).
 * Mutations resolve to the full envelope `{ success, data, message }` so callers can toast the server's message
 * (e.g. "Product has orders, so it was archived instead of deleted").
 */
const P = "SellerProducts";
export const sellerApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    // ---- onboarding / profile ----
    sellerProfile: b.query({ query: () => "/seller/profile", transformResponse: unwrap, providesTags: ["SellerProfile"] }),
    applySeller: b.mutation({ query: (body) => ({ url: "/seller/apply", method: "POST", body }), invalidatesTags: ["SellerProfile"] }),
    updateSellerProfile: b.mutation({ query: (body) => ({ url: "/seller/profile", method: "PUT", body }), invalidatesTags: ["SellerProfile"] }),

    // ---- products ----
    /** params: page, limit, status, q, lowStock ("true") */
    sellerProducts: b.query({ query: (params) => `/seller/products${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: [P] }),
    sellerProduct: b.query({ query: (id) => `/seller/products/${id}`, transformResponse: unwrap, providesTags: (_r, _e, id) => [{ type: P, id }] }),
    createSellerProduct: b.mutation({ query: (body) => ({ url: "/seller/products", method: "POST", body }), invalidatesTags: [P] }),
    updateSellerProduct: b.mutation({
      query: ({ id, ...body }) => ({ url: `/seller/products/${id}`, method: "PUT", body }),
      invalidatesTags: (_r, _e, a) => [P, { type: P, id: a.id }, "Products", "Product"],
    }),
    /** { id, variantId, stock?, price?, mrp? } (paise) */
    updateSellerStock: b.mutation({
      query: ({ id, ...body }) => ({ url: `/seller/products/${id}/stock`, method: "PATCH", body }),
      invalidatesTags: (_r, _e, a) => [P, { type: P, id: a.id }, "Products", "Product"],
    }),
    submitSellerProduct: b.mutation({
      query: (id) => ({ url: `/seller/products/${id}/submit`, method: "POST" }),
      invalidatesTags: (_r, _e, id) => [P, { type: P, id }, "Products"],
    }),
    archiveSellerProduct: b.mutation({
      query: (id) => ({ url: `/seller/products/${id}/archive`, method: "POST" }),
      invalidatesTags: (_r, _e, id) => [P, { type: P, id }, "Products", "Product"],
    }),
    deleteSellerProduct: b.mutation({
      query: (id) => ({ url: `/seller/products/${id}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, id) => [P, { type: P, id }, "Products", "Product"],
    }),
    /** { csv } -> data: { created, errors: [{ line?, product?, message }] } */
    importSellerProducts: b.mutation({ query: (body) => ({ url: "/seller/products/import", method: "POST", body }), invalidatesTags: [P] }),

    // ---- orders ----
    /** params: page, limit, itemStatus, q (order number) */
    sellerOrders: b.query({ query: (params) => `/seller/orders${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: ["SellerOrders"] }),
    sellerOrder: b.query({ query: (id) => `/seller/orders/${id}`, transformResponse: unwrap, providesTags: (_r, _e, id) => [{ type: "SellerOrders", id }] }),
    /** { orderId, itemId, status, tracking?: { carrier, trackingNumber, url? }, note? } */
    updateSellerOrderItem: b.mutation({
      query: ({ orderId, itemId, ...body }) => ({ url: `/seller/orders/${orderId}/items/${itemId}`, method: "PATCH", body }),
      invalidatesTags: (_r, _e, a) => ["SellerOrders", { type: "SellerOrders", id: a.orderId }, "SellerEarnings"],
    }),

    // ---- returns ----
    sellerReturns: b.query({ query: (params) => `/seller/returns${qs(params)}`, transformResponse: unwrap, providesTags: ["SellerReturns"] }),
    /** { id, action: approve|reject|receive, note? } */
    decideSellerReturn: b.mutation({
      query: ({ id, ...body }) => ({ url: `/seller/returns/${id}`, method: "PATCH", body }),
      invalidatesTags: ["SellerReturns", "SellerOrders", "SellerEarnings", P],
    }),

    // ---- money & analytics ----
    /** -> { balances: { pending, available, paidOut }, ledger, payouts, meta } */
    sellerEarnings: b.query({
      query: (params) => `/seller/earnings${qs(params)}`,
      transformResponse: (r) => ({ ...r.data, meta: r.meta }),
      providesTags: ["SellerEarnings"],
    }),
    sellerAnalytics: b.query({
      query: (days = 30) => `/seller/analytics${qs({ days })}`,
      transformResponse: unwrap,
      providesTags: ["SellerEarnings", "SellerOrders", P],
    }),

    // ---- reviews & questions ----
    sellerReviews: b.query({ query: (params) => `/seller/reviews${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: ["SellerReviews"] }),
    replySellerReview: b.mutation({
      query: ({ id, text }) => ({ url: `/seller/reviews/${id}/reply`, method: "POST", body: { text } }),
      invalidatesTags: ["SellerReviews", "Reviews"],
    }),
    /** Unanswered questions. Answer with catalog.js useAnswerQuestionMutation (invalidates "Questions"). */
    sellerQuestions: b.query({ query: () => "/seller/questions", transformResponse: unwrap, providesTags: ["SellerReviews", "Questions"] }),

    // ---- AI ----
    /** { name?, brand?, categoryId?, specs?, notes?, language? } -> { title, description, highlights, tags, seoTitle, seoDescription } */
    aiListing: b.mutation({ query: (body) => ({ url: "/seller/ai/listing", method: "POST", body }), transformResponse: unwrap }),
  }),
});

export const {
  useSellerProfileQuery,
  useApplySellerMutation,
  useUpdateSellerProfileMutation,
  useSellerProductsQuery,
  useSellerProductQuery,
  useCreateSellerProductMutation,
  useUpdateSellerProductMutation,
  useUpdateSellerStockMutation,
  useSubmitSellerProductMutation,
  useArchiveSellerProductMutation,
  useDeleteSellerProductMutation,
  useImportSellerProductsMutation,
  useSellerOrdersQuery,
  useSellerOrderQuery,
  useUpdateSellerOrderItemMutation,
  useSellerReturnsQuery,
  useDecideSellerReturnMutation,
  useSellerEarningsQuery,
  useSellerAnalyticsQuery,
  useSellerReviewsQuery,
  useReplySellerReviewMutation,
  useSellerQuestionsQuery,
  useAiListingMutation,
} = sellerApi;
