import { createSlice } from "@reduxjs/toolkit";
import { userSliceSuccess } from "../user/userSlice";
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

const signinSlice = createSlice({
    name : "signin",
    initialState,

    reducers : {
    signInRequest(state) {
      state.loading = true;
      state.error = null;
      state.message = null;
    },
    signInSuccess(state, action) {
      state.loading = false;
      state.error = null;
      state.message = action.payload;
    },

    signInFailed(state, action) {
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

export const generateOTP = (email) => async(dispatch) => {
  try {
    const response = await axiosInstance.post("/get/otp", {email});
    dispatch(signinSlice.actions.signInSuccess(response?.data?.message));    
  } catch (error) {
      signinSlice.actions.signInFailed(error?.response?.data.message);
  }
} 

export const submitUserSignIn = (user) => async (dispatch) => {
  try {
    dispatch(signinSlice.actions.signInRequest());
    // console.log("User Data : ", user);
    const response = await axiosInstance.post("/signin", user);

    // 1. Dispatch signin success message
    dispatch(signinSlice.actions.signInSuccess(response?.data?.message));

    // 2. Dispatch user data to user slice
    dispatch(userSliceSuccess(response?.data));

  } catch (error) {
    signinSlice.actions.signInFailed(error?.response?.data.message);
  }
};


export const clearAllSignInErrors = () => (dispatch) => {
  dispatch(signinSlice.actions.clearAllErrors());
}


export default signinSlice.reducer;