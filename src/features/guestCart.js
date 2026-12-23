import { createSlice } from "@reduxjs/toolkit";

/**
 * Cart for signed-out shoppers, persisted in localStorage.
 * Items: { product, variant, qty, snapshot: { name, slug, image, price, mrp, attributes } }
 * It is sent as `guestCart` on login / OTP verification and merged server-side, then cleared.
 */
const KEY = "ss_guest_cart";

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

let last;
export function persistGuestCart(state) {
  if (state === last) return;
  last = state;
  try {
    localStorage.setItem(KEY, JSON.stringify(state.items));
  } catch {
    /* storage unavailable */
  }
}

const slice = createSlice({
  name: "guestCart",
  initialState: { items: load() },
  reducers: {
    guestAdd(state, { payload }) {
      const line = state.items.find((i) => i.product === payload.product && i.variant === payload.variant);
      if (line) line.qty = Math.min(10, line.qty + (payload.qty || 1));
      else state.items.push({ ...payload, qty: Math.min(10, payload.qty || 1) });
    },
    guestSetQty(state, { payload: { product, variant, qty } }) {
      const line = state.items.find((i) => i.product === product && i.variant === variant);
      if (line) line.qty = Math.max(1, Math.min(10, qty));
    },
    guestRemove(state, { payload: { product, variant } }) {
      state.items = state.items.filter((i) => !(i.product === product && i.variant === variant));
    },
    guestClear(state) {
      state.items = [];
    },
  },
});

export const { guestAdd, guestSetQty, guestRemove, guestClear } = slice.actions;
export default slice.reducer;

/** Payload for /auth/login and /auth/otp/verify */
export const guestCartPayload = (items) => items.map(({ product, variant, qty }) => ({ product, variant, qty }));
