import { baseApi, session, unwrap } from "./base.js";

const loginEffects = async (_arg, { queryFulfilled, dispatch }) => {
  try {
    await queryFulfilled;
    session.mark();
    dispatch(baseApi.util.invalidateTags(["Me", "Cart", "Wishlist", "Orders", "Addresses", "Notifications"]));
  } catch {
    /* handled by caller */
  }
};

export const authApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    config: b.query({ query: () => "/config", transformResponse: unwrap, providesTags: ["Config"], keepUnusedDataFor: 3600 }),
    me: b.query({
      query: () => "/auth/me",
      transformResponse: (r) => r.data.user,
      providesTags: ["Me"],
      // Also covers Google sign-in, which comes back as a plain redirect.
      onQueryStarted: (_arg, { queryFulfilled }) => queryFulfilled.then(session.mark, () => {}),
    }),
    signup: b.mutation({ query: (body) => ({ url: "/auth/signup", method: "POST", body }) }),
    sendOtp: b.mutation({ query: (body) => ({ url: "/auth/otp/send", method: "POST", body }) }),
    verifyOtp: b.mutation({
      query: (body) => ({ url: "/auth/otp/verify", method: "POST", body }),
      transformResponse: (r) => r.data.user,
      onQueryStarted: loginEffects,
    }),
    login: b.mutation({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      transformResponse: (r) => r.data.user,
      onQueryStarted: loginEffects,
    }),
    logout: b.mutation({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      async onQueryStarted(_a, { queryFulfilled, dispatch }) {
        await queryFulfilled.catch(() => {});
        session.clear();
        dispatch(baseApi.util.resetApiState());
      },
    }),
    logoutAll: b.mutation({
      query: () => ({ url: "/auth/logout-all", method: "POST" }),
      async onQueryStarted(_a, { queryFulfilled, dispatch }) {
        await queryFulfilled.catch(() => {});
        session.clear();
        dispatch(baseApi.util.resetApiState());
      },
    }),
    forgotPassword: b.mutation({ query: (body) => ({ url: "/auth/password/forgot", method: "POST", body }) }),
    resetPassword: b.mutation({ query: (body) => ({ url: "/auth/password/reset", method: "POST", body }) }),
    changePassword: b.mutation({ query: (body) => ({ url: "/auth/password/change", method: "POST", body }), invalidatesTags: ["Sessions"] }),
    sessions: b.query({ query: () => "/auth/sessions", transformResponse: unwrap, providesTags: ["Sessions"] }),
    revokeSession: b.mutation({ query: (id) => ({ url: `/auth/sessions/${id}`, method: "DELETE" }), invalidatesTags: ["Sessions"] }),
    updateProfile: b.mutation({
      query: (body) => ({ url: "/users/me", method: "PATCH", body }),
      transformResponse: (r) => r.data.user,
      invalidatesTags: ["Me"],
    }),
    uploadSignature: b.mutation({ query: (folder) => ({ url: `/uploads/signature?folder=${folder}` }), transformResponse: unwrap }),
  }),
});

export const {
  useConfigQuery,
  useMeQuery,
  useSignupMutation,
  useSendOtpMutation,
  useVerifyOtpMutation,
  useLoginMutation,
  useLogoutMutation,
  useLogoutAllMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useChangePasswordMutation,
  useSessionsQuery,
  useRevokeSessionMutation,
  useUpdateProfileMutation,
  useUploadSignatureMutation,
} = authApi;
