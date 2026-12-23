import { configureStore } from '@reduxjs/toolkit';
import signupReducer from './features/auth/signupSlice'; // ✅ Make sure the path is correct
import signinReducer from './features/auth/signinSlice'
import resetpassReducer from "./features/auth/resetPassSlice"
import otpVerifyReducer from "./features/otp/otpVerify";
import userReducer  from './features/user/userSlice';

import mobileMenuReducer from './features/mobile/mobileMenuSlice';

const store = configureStore({
  reducer: {
    signup: signupReducer,
    signin: signinReducer,
    resetPass: resetpassReducer,
    otpVerify: otpVerifyReducer,
    user: userReducer,
    mobileMenu: mobileMenuReducer,
  },
});

export default store;
