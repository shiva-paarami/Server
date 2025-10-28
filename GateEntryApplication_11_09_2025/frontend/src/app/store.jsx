import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice";
import gateReducer from "../features/gate/gateSlice";
export const store = configureStore({
  reducer: {
    auth: authReducer,
    gate: gateReducer, // ✅ registered under 'gate
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});
