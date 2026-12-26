import { baseApi, unwrap, unwrapWithMeta } from "./base.js";

const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  return s.toString() ? `?${s}` : "";
};

export const catalogApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    categories: b.query({ query: () => "/categories", transformResponse: unwrap, keepUnusedDataFor: 600 }),
    category: b.query({ query: (slug) => `/categories/${slug}`, transformResponse: unwrap }),
    home: b.query({ query: () => "/cms/home", transformResponse: unwrap, keepUnusedDataFor: 120 }),
    /** params: q, category, brand, minPrice, maxPrice (paise), rating, discount, inStock, size, color, store, sort, page, limit, ids */
    products: b.query({ query: (params) => `/products${qs(params)}`, transformResponse: unwrapWithMeta, providesTags: ["Products"] }),
    facets: b.query({ query: (params) => `/products/facets${qs(params)}`, transformResponse: unwrap }),
    suggest: b.query({ query: (q) => `/products/suggest${qs({ q })}`, transformResponse: unwrap }),
    product: b.query({ query: (slug) => `/products/${slug}`, transformResponse: unwrap, providesTags: (_r, _e, slug) => [{ type: "Product", id: slug }] }),
    related: b.query({ query: (id) => `/products/${id}/related`, transformResponse: unwrap }),
    reviews: b.query({
      query: ({ productId, ...params }) => `/products/${productId}/reviews${qs(params)}`,
      transformResponse: unwrapWithMeta,
      providesTags: (_r, _e, a) => [{ type: "Reviews", id: a.productId }],
    }),
    reviewSummary: b.query({ query: (productId) => `/products/${productId}/review-summary`, transformResponse: unwrap }),
    createReview: b.mutation({
      query: ({ productId, ...body }) => ({ url: `/products/${productId}/reviews`, method: "POST", body }),
      invalidatesTags: (_r, _e, a) => [{ type: "Reviews", id: a.productId }, "Product"],
    }),
    updateReview: b.mutation({ query: ({ id, ...body }) => ({ url: `/reviews/${id}`, method: "PUT", body }), invalidatesTags: ["Reviews", "Product"] }),
    deleteReview: b.mutation({ query: (id) => ({ url: `/reviews/${id}`, method: "DELETE" }), invalidatesTags: ["Reviews", "Product"] }),
    helpfulReview: b.mutation({ query: (id) => ({ url: `/reviews/${id}/helpful`, method: "POST" }), transformResponse: unwrap }),
    reportReview: b.mutation({ query: (id) => ({ url: `/reviews/${id}/report`, method: "POST" }) }),
    questions: b.query({
      query: ({ productId, ...params }) => `/products/${productId}/questions${qs(params)}`,
      transformResponse: unwrapWithMeta,
      providesTags: (_r, _e, a) => [{ type: "Questions", id: a.productId }],
    }),
    askQuestion: b.mutation({
      query: ({ productId, question }) => ({ url: `/products/${productId}/questions`, method: "POST", body: { question } }),
      invalidatesTags: (_r, _e, a) => [{ type: "Questions", id: a.productId }],
    }),
    answerQuestion: b.mutation({ query: ({ id, text }) => ({ url: `/questions/${id}/answers`, method: "POST", body: { text } }), invalidatesTags: ["Questions"] }),
    store: b.query({ query: (slug) => `/stores/${slug}`, transformResponse: unwrap }),
    checkPincode: b.query({ query: (pincode) => `/shipping/check${qs({ pincode })}`, transformResponse: unwrap }),
    subscribe: b.mutation({ query: (body) => ({ url: "/newsletter/subscribe", method: "POST", body }) }),
    contactSupport: b.mutation({ query: (body) => ({ url: "/support/tickets", method: "POST", body }), invalidatesTags: ["Tickets"] }),
    assistantChat: b.mutation({ query: (messages) => ({ url: "/assistant/chat", method: "POST", body: { messages } }), transformResponse: unwrap }),
  }),
});

export const {
  useCategoriesQuery,
  useCategoryQuery,
  useHomeQuery,
  useProductsQuery,
  useFacetsQuery,
  useSuggestQuery,
  useProductQuery,
  useRelatedQuery,
  useReviewsQuery,
  useReviewSummaryQuery,
  useCreateReviewMutation,
  useUpdateReviewMutation,
  useDeleteReviewMutation,
  useHelpfulReviewMutation,
  useReportReviewMutation,
  useQuestionsQuery,
  useAskQuestionMutation,
  useAnswerQuestionMutation,
  useStoreQuery,
  useLazyCheckPincodeQuery,
  useSubscribeMutation,
  useContactSupportMutation,
  useAssistantChatMutation,
} = catalogApi;
