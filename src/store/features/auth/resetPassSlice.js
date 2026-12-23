import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_RESET_PASS,
  withCredentials: true, // very important
});


const initialState = {
  loading: false,
  error: null,
  message: null,
};

const resetPassSlice = createSlice({
    name : "resetPass",
    initialState,

    reducers : {
    resetPassRequest(state) {
      state.loading = true;
      state.error = null;
      state.message = null;
    },
    resetPassSuccess(state, action) {
      state.loading = false;
      state.error = null;
      state.message = action.payload;
    },

    resetPassFailed(state, action) {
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


export const submitUserresetPass = (email) => async (dispatch) => {
  try {
    dispatch(resetPassSlice.actions.resetPassRequest());
    // console.log("User email : =>  ", email);
    const response = await axiosInstance.post("/forgot", {email});
    dispatch(resetPassSlice.actions.resetPassSuccess(response?.data?.message));
  } catch (error) {
    resetPassSlice.actions.resetPassFailed(error?.response?.data.message);
  }
};


export const clearAllresetPassErrors = () => (dispatch) => {
  dispatch(resetPassSlice.actions.clearAllErrors());
}


export default resetPassSlice.reducer;