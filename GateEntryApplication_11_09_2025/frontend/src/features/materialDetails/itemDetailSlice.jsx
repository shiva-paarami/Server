import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

// Thunk to submit items
export const submitItemDetails = createAsyncThunk(
  "itemDetails/submit",
  async (items, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/item-details`,
        { items },
        { withCredentials: true, headers: { "x-csrf-token": token } }
      );
      return response.data;
    } catch (err) {
      return rejectWithValue(err.response.data || err.message);
    }
  }
);

const itemDetailSlice = createSlice({
  name: "itemDetails",
  initialState: { loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(submitItemDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(submitItemDetails.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(submitItemDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default itemDetailSlice.reducer;
