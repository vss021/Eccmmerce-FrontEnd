import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";


const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_AUTH_URL,
  withCredentials: true, // very important
});

// ✅ Declare initialState correctly
const initialState = {
  loading: false,
  error: null,
  message: null,
};

const signupSlice = createSlice({
  name: "signup",
  initialState,

  reducers: {
    signUpRequest(state) {
      state.loading = true;
      state.error = null;
      state.message = null;
    },

    signUpSuccess(state, action) {
      state.loading = false;
      state.error = null;
      state.message = action.payload;
    },

    signUpFailed(state, action) {
      state.loading = false;
      state.error = action.payload;
      state.message = null;
    },
    clearAllErrors(state) {
      state.error = null;
      state.loading = false;
      state.message = null
    }
  },
});


export const submitUserSignUp = (user) => async (dispatch) => {
  try {
    dispatch(signupSlice.actions.signUpRequest());
    // console.log("User Data : ", user);
    const response = await axiosInstance.post("/signup", user);
    dispatch(signupSlice.actions.signUpSuccess(response?.data?.message));
  } catch (error) {
    signupSlice.actions.signUpFailed(error?.response?.data.message);
  }
};


export const clearAllSignUpErrors = () => (dispatch) => {
  dispatch(signupSlice.actions.clearAllErrors());
}


export default signupSlice.reducer;
