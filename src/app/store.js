import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { baseApi } from "../api/base.js";
import guestCart, { persistGuestCart } from "../features/guestCart.js";

export function makeStore(preloadedState) {
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer, guestCart },
    middleware: (gDM) => gDM().concat(baseApi.middleware),
    preloadedState,
  });
  setupListeners(store.dispatch);
  store.subscribe(() => persistGuestCart(store.getState().guestCart));
  return store;
}

export const store = makeStore();
