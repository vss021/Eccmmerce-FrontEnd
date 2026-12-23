import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_AUTH_URL,
  withCredentials: true, // very important
});


const initialState = {
  loading: false,
  error: null,
  message: null,
};


const otpVerifySlice = createSlice({
    name : "otpVerify",
    initialState,

    reducers : {
    otpVerifyRequest(state) {
      state.loading = true;
      state.error = null;
      state.message = null;
    },
    otpVerifySuccess(state, action) {
      state.loading = false;
      state.error = null;
      state.message = action.payload;
    },

    otpVerifyFailed(state, action) {
      state.loading = false;
      state.error = action.payload;
      state.message = null;
    },

    clearAllErrors(state) {
      state.error = null;
      state.loading = false;
      state.message = null
    },
}
});





export const verifyUserOTP = ({email, userOtp}) => async(dispatch) => {
    try {
        dispatch(otpVerifySlice.actions.otpVerifyRequest());
        
        const response = await axiosInstance.post("/otp/varify", {email, userOtp});

        dispatch(otpVerifySlice.actions.otpVerifySuccess(response.data.message));

    } catch (error) {
        dispatch(otpVerifySlice.actions.otpVerifyFailed(error.message));
        dispatch(otpVerifySlice.actions.clearAllErrors());
    }
} 

export const clearOtpVerifyErrors = () => (dispatch) => {
  dispatch(otpVerifySlice.actions.clearAllErrors());
}

export default otpVerifySlice.reducer;