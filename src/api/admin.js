import { baseApi, unwrap, unwrapWithMeta } from "./base.js";

export const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  return s.toString() ? `?${s}` : "";
};

/**
 * Admin console endpoints (/api/v1/admin/*).
 * Every query provides { type: "Admin", id: <DOMAIN> }; mutations invalidate their domain plus STATS (dashboard/badges)
 * and AUDIT (they write audit entries). Queries unwrap the envelope; paginated lists return { items, meta }.
 * Mutations resolve to the full envelope `{ success, data, message }`.
 */
const t = (...ids) => ids.map((id) => ({ type: "Admin", id }));
const inv = (...ids) => t(...ids, "STATS", "AUDIT");

export const adminApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    // ---- dashboard ----
    /** -> { kpis, queues, daily, statusBreakdown, paymentMethods, topProducts, topCategories } */
    adminStats: b.query({ query: (days = 30) => `/admin/stats${qs({ days })}`, transformResponse: unwrap, providesTags: t("STATS") }),

    // ---- users ----
    /** params: page, limit, q, role, status */
    adminUsers: b.query({ query: (params) => `/admin/users${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: t("USERS") }),
    /** -> { user, stats: { orders, spend }, logins, seller } */
    adminUser: b.query({ query: (id) => `/admin/users/${id}`, transformResponse: unwrap, providesTags: (_r, _e, id) => [...t("USERS"), { type: "Admin", id: `USER-${id}` }] }),
    /** { id, role?, status?: active|banned, reason? } */
    adminUpdateUser: b.mutation({ query: ({ id, ...body }) => ({ url: `/admin/users/${id}`, method: "PATCH", body }), invalidatesTags: inv("USERS", "SELLERS") }),
    adminForceLogout: b.mutation({ query: (id) => ({ url: `/admin/users/${id}/logout`, method: "POST" }), invalidatesTags: t("AUDIT") }),

    // ---- sellers ----
    /** params: page, limit, status (pending|approved|rejected|suspended) */
    adminSellers: b.query({ query: (params) => `/admin/sellers${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: t("SELLERS") }),
    /** { id, decision?: approve|reject|suspend|reinstate, notes?, commissionRate?: number|null, autoApproveProducts? } */
    adminUpdateSeller: b.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/sellers/${id}`, method: "PATCH", body }),
      invalidatesTags: [...inv("SELLERS", "USERS", "PRODUCTS", "PAYOUTS"), "Products"],
    }),

    // ---- products ----
    /** params: page, limit, status, q, seller */
    adminProducts: b.query({ query: (params) => `/admin/products${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: t("PRODUCTS") }),
    /** { id, action: approve|reject|feature|unfeature|archive, reason? } */
    adminModerateProduct: b.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/products/${id}`, method: "PATCH", body }),
      invalidatesTags: [...inv("PRODUCTS"), "Products", "Product", "SellerProducts"],
    }),

    // ---- categories ----
    /** flat list with productCount */
    adminCategories: b.query({ query: () => "/admin/categories", transformResponse: unwrap, providesTags: t("CATEGORIES") }),
    adminCreateCategory: b.mutation({ query: (body) => ({ url: "/admin/categories", method: "POST", body }), invalidatesTags: inv("CATEGORIES") }),
    adminUpdateCategory: b.mutation({ query: ({ id, ...body }) => ({ url: `/admin/categories/${id}`, method: "PUT", body }), invalidatesTags: inv("CATEGORIES") }),
    adminDeleteCategory: b.mutation({ query: (id) => ({ url: `/admin/categories/${id}`, method: "DELETE" }), invalidatesTags: inv("CATEGORIES") }),

    // ---- orders ----
    /** params: page, limit, status, payment, q, from, to */
    adminOrders: b.query({ query: (params) => `/admin/orders${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: t("ORDERS") }),
    /** order (user + items.seller populated) + returns[] */
    adminOrder: b.query({ query: (id) => `/admin/orders/${id}`, transformResponse: unwrap, providesTags: (_r, _e, id) => [...t("ORDERS"), { type: "Admin", id: `ORDER-${id}` }] }),
    /** { orderId, itemId, status, tracking?, note? } */
    adminUpdateOrderItem: b.mutation({
      query: ({ orderId, itemId, ...body }) => ({ url: `/admin/orders/${orderId}/items/${itemId}`, method: "PATCH", body }),
      invalidatesTags: [...inv("ORDERS", "PAYOUTS"), "SellerOrders", "Orders", "Order"],
    }),
    /** { id, itemIds?, reason } */
    adminCancelOrder: b.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/orders/${id}/cancel`, method: "POST", body }),
      invalidatesTags: [...inv("ORDERS", "PAYOUTS"), "SellerOrders", "Orders", "Order"],
    }),
    /** { id, amount (paise), reason, to: wallet|source } */
    adminRefundOrder: b.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/orders/${id}/refund`, method: "POST", body }),
      invalidatesTags: [...inv("ORDERS"), "Orders", "Order", "Wallet"],
    }),

    // ---- coupons ----
    adminCoupons: b.query({ query: () => "/admin/coupons", transformResponse: unwrap, providesTags: t("COUPONS") }),
    adminCreateCoupon: b.mutation({ query: (body) => ({ url: "/admin/coupons", method: "POST", body }), invalidatesTags: inv("COUPONS") }),
    adminUpdateCoupon: b.mutation({ query: ({ id, ...body }) => ({ url: `/admin/coupons/${id}`, method: "PUT", body }), invalidatesTags: inv("COUPONS") }),
    adminDeleteCoupon: b.mutation({ query: (id) => ({ url: `/admin/coupons/${id}`, method: "DELETE" }), invalidatesTags: inv("COUPONS") }),

    // ---- banners ----
    adminBanners: b.query({ query: () => "/admin/banners", transformResponse: unwrap, providesTags: t("BANNERS") }),
    adminCreateBanner: b.mutation({ query: (body) => ({ url: "/admin/banners", method: "POST", body }), invalidatesTags: t("BANNERS") }),
    adminUpdateBanner: b.mutation({ query: ({ id, ...body }) => ({ url: `/admin/banners/${id}`, method: "PUT", body }), invalidatesTags: t("BANNERS") }),
    adminDeleteBanner: b.mutation({ query: (id) => ({ url: `/admin/banners/${id}`, method: "DELETE" }), invalidatesTags: t("BANNERS") }),

    // ---- reviews ----
    /** params: page, limit, status (published|hidden), reported ("true") */
    adminReviews: b.query({ query: (params) => `/admin/reviews${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: t("REVIEWS") }),
    /** { id, status: published|hidden } */
    adminModerateReview: b.mutation({
      query: ({ id, status }) => ({ url: `/admin/reviews/${id}`, method: "PATCH", body: { status } }),
      invalidatesTags: [...inv("REVIEWS"), "Reviews", "Product", "SellerReviews"],
    }),

    // ---- returns ----
    adminReturns: b.query({ query: (params) => `/admin/returns${qs(params)}`, transformResponse: unwrap, providesTags: t("RETURNS") }),
    /** { id, action: approve|reject|receive, note? } */
    adminDecideReturn: b.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/returns/${id}`, method: "PATCH", body }),
      invalidatesTags: [...inv("RETURNS", "ORDERS", "PAYOUTS"), "SellerReturns", "SellerEarnings", "Returns"],
    }),

    // ---- tickets ----
    adminTickets: b.query({ query: (params) => `/admin/tickets${qs(params)}`, transformResponse: unwrap, providesTags: t("TICKETS") }),
    /** { id, status?, reply? } */
    adminUpdateTicket: b.mutation({ query: ({ id, ...body }) => ({ url: `/admin/tickets/${id}`, method: "PATCH", body }), invalidatesTags: [...t("TICKETS", "STATS"), "Tickets"] }),

    // ---- payouts ----
    /** -> [{ seller, amount, entries, store: { storeName, bank } }] */
    adminPendingPayouts: b.query({ query: () => "/admin/payouts/pending", transformResponse: unwrap, providesTags: t("PAYOUTS") }),
    adminPayouts: b.query({ query: () => "/admin/payouts", transformResponse: unwrap, providesTags: t("PAYOUTS") }),
    /** { sellerId, reference, note? } */
    adminCreatePayout: b.mutation({ query: (body) => ({ url: "/admin/payouts", method: "POST", body }), invalidatesTags: [...inv("PAYOUTS"), "SellerEarnings"] }),

    // ---- reports, audit, subscribers ----
    /** params: from, to -> [{ rate, state, taxable, tax, items }] */
    adminGstReport: b.query({ query: (params) => `/admin/reports/gst${qs(params)}`, transformResponse: unwrap, providesTags: t("REPORTS") }),
    /** params: page, limit, action (prefix), actor */
    adminAudit: b.query({ query: (params) => `/admin/audit${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: t("AUDIT") }),
    adminSubscribers: b.query({ query: (params) => `/admin/subscribers${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: t("SUBSCRIBERS") }),
  }),
});

export const {
  useAdminStatsQuery,
  useAdminUsersQuery,
  useAdminUserQuery,
  useAdminUpdateUserMutation,
  useAdminForceLogoutMutation,
  useAdminSellersQuery,
  useAdminUpdateSellerMutation,
  useAdminProductsQuery,
  useAdminModerateProductMutation,
  useAdminCategoriesQuery,
  useAdminCreateCategoryMutation,
  useAdminUpdateCategoryMutation,
  useAdminDeleteCategoryMutation,
  useAdminOrdersQuery,
  useAdminOrderQuery,
  useAdminUpdateOrderItemMutation,
  useAdminCancelOrderMutation,
  useAdminRefundOrderMutation,
  useAdminCouponsQuery,
  useAdminCreateCouponMutation,
  useAdminUpdateCouponMutation,
  useAdminDeleteCouponMutation,
  useAdminBannersQuery,
  useAdminCreateBannerMutation,
  useAdminUpdateBannerMutation,
  useAdminDeleteBannerMutation,
  useAdminReviewsQuery,
  useAdminModerateReviewMutation,
  useAdminReturnsQuery,
  useAdminDecideReturnMutation,
  useAdminTicketsQuery,
  useAdminUpdateTicketMutation,
  useAdminPendingPayoutsQuery,
  useAdminPayoutsQuery,
  useAdminCreatePayoutMutation,
  useAdminGstReportQuery,
  useAdminAuditQuery,
  useAdminSubscribersQuery,
} = adminApi;
