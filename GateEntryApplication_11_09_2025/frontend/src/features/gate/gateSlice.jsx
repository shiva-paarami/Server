//=========================================================================================================//

import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Fetch all gate entries
export const fetchGateEntries = createAsyncThunk(
  "gate/fetchAll",
  async (_, thunkAPI) => {
    try {
      const response = await axios.get(`${API_URL}/api/entry/user`, {
        withCredentials: true,
      });
      return response.data; // Should be: { data: [...] }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Error fetching gate entries"
      );
    }
  }
);

// Submit new gate entry
export const submitGateEntry = createAsyncThunk(
  "gate/submit",
  async (entryData, thunkAPI) => {
    try {
      const csrfResponse = await axios.get(`${API_URL}/api/csrf-token`, {
        withCredentials: true,
      });
      const csrfToken = csrfResponse.data.csrfToken;

      const response = await axios.post(`${API_URL}/api/entry`, entryData, {
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        withCredentials: true,
      });

      return response.data.data; // Flat entry object
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to submit gate entry"
      );
    }
  }
);

// Update gate entry
export const updateGateEntry = createAsyncThunk(
  "gate/update",
  async ({ id, updatedData }, thunkAPI) => {
    try {
      const csrfResponse = await axios.get(`${API_URL}/api/csrf-token`, {
        withCredentials: true,
      });
      const csrfToken = csrfResponse.data.csrfToken;

      const response = await axios.put(
        `${API_URL}/api/entry/${id}`,
        updatedData,
        {
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken,
          },
          withCredentials: true,
        }
      );

      return response.data.data; // Flat updated entry
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Error updating gate entry"
      );
    }
  }
);

// Update PO number
export const updatePO = createAsyncThunk(
  "gate/updatePO",
  async ({ vendorChallanNumber, gateEntryNumber, purchaseOrderNumber }, thunkAPI) => {
    try {
      const csrfResponse = await axios.get(`${API_URL}/api/csrf-token`, {
        withCredentials: true,
      });
      const csrfToken = csrfResponse.data.csrfToken;

      const response = await axios.post(
        `${API_URL}/api/entry/update-po`,  // ✅ matches your backend
        {
          vendorChallanNumber,
          gateEntryNumber,
          purchaseOrderNumber,
        },
        {
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken,
          },
          withCredentials: true,
        }
      );

      return response.data; // success response
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Error updating PO number"
      );
    }
  }
);

// Delete gate entry
export const deleteGateEntry = createAsyncThunk(
  "gate/delete",
  async (id, thunkAPI) => {
    try {
      const csrfResponse = await axios.get(`${API_URL}/api/csrf-token`, {
        withCredentials: true,
      });
      const csrfToken = csrfResponse.data.csrfToken;

      await axios.delete(`${API_URL}/api/entry/${id}`, {
        headers: {
          "X-CSRF-Token": csrfToken,
        },
        withCredentials: true,
      });

      return id;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Error deleting gate entry"
      );
    }
  }
);

const gateSlice = createSlice({
  name: "gate",
  initialState: {
    entries: [],
    isLoading: false,
    isSuccess: false,
    isError: false,
    message: "",
  },
  reducers: {
    addGateEntry: (state, action) => {
      if (!Array.isArray(state.entries)) {
        state.entries = [];
      }
      state.entries.push(action.payload);
    },
    resetGateState: (state) => {
      state.entries = [];
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.message = "";
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchGateEntries.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchGateEntries.fulfilled, (state, action) => {
        state.isLoading = false;
        state.entries = Array.isArray(action.payload?.data)
          ? action.payload.data
          : [];
      })
      .addCase(fetchGateEntries.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })

      // Submit
      .addCase(submitGateEntry.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(submitGateEntry.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        if (!Array.isArray(state.entries)) {
          state.entries = [];
        }
        state.entries.push(action.payload);
      })
      .addCase(submitGateEntry.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })

      // Update
      .addCase(updateGateEntry.fulfilled, (state, action) => {
        const updatedEntry = action.payload;
        const index = state.entries.findIndex(
          (entry) => entry.id === updatedEntry.id
        );
        if (index !== -1) {
          state.entries[index] = updatedEntry;
        }
      })
      .addCase(updateGateEntry.rejected, (state, action) => {
        state.isError = true;
        state.message = action.payload;
      })

      // Delete
      .addCase(deleteGateEntry.fulfilled, (state, action) => {
        state.entries = state.entries.filter(
          (entry) => entry.id !== action.payload
        );
      })
      .addCase(deleteGateEntry.rejected, (state, action) => {
        state.isError = true;
        state.message = action.payload;
      })

      .addCase(updatePO.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updatePO.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.message = "PO updated successfully";
      })
      .addCase(updatePO.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      
  },
});

export const { addGateEntry, resetGateState } = gateSlice.actions;
export default gateSlice.reducer;
