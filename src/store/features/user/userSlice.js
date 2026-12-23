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
  user: {},
  role: "user",
};

const userSlice = createSlice({
  name: "user",
  initialState,

  reducers: {
    userSliceRequest(state) {
      state.loading = true;
    },
    userSliceSuccess(state, action) {
      state.loading = false;
      state.error = null;
      state.user = action.payload.useData;
      state.role = action.payload.useData.role;
    },
    userSliceFailed(state, action) {
      state.loading = false;
      state.error = action.payload;
      state.message = null;
    },

    clearAllErrors(state) {
      state.error = null;
      state.loading = false;
      state.message = null;
    },
  },
});

export const getUserData = () => async (dispatch) => {
  try {
    dispatch(userSlice.actions.userSliceRequest());
    const response = await axiosInstance.get("/getuser");
    console.log("Response:", response.data);

    dispatch(userSlice.actions.userSliceSuccess(response.data));
  } catch (error) {
    dispatch(userSlice.actions.userSliceFailed(error?.response?.data?.message));
  }
};


export const updateUserProfile = (formData) => async (dispatch) => {
  try {
    dispatch(userSlice.actions.userSliceRequest());

    const response = await axiosInstance.post("/update", formData);

    dispatch(userSlice.actions.userSliceSuccess(response.data));
  } catch (error) {
    dispatch(userSlice.actions.clearAllErrors(error?.response?.data?.message));
  }
};


export const {
  userSliceRequest,
  userSliceSuccess,
  userSliceFailed,
  clearAllErrors,
} = userSlice.actions;
export default userSlice.reducer;
