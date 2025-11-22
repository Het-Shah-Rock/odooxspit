import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_URL = 'http://localhost:3000/api/suppliers';

interface Supplier {
    id: number;
    name: string;
    contact_person: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    created_at: string;
}

interface SupplierState {
    suppliers: Supplier[];
    isLoading: boolean;
    isError: boolean;
    isSuccess: boolean;
    message: string;
}

const initialState: SupplierState = {
    suppliers: [],
    isLoading: false,
    isError: false,
    isSuccess: false,
    message: '',
};

// Get all suppliers
export const getSuppliers = createAsyncThunk(
    'suppliers/getAll',
    async (_, thunkAPI) => {
        try {
            const response = await axios.get(API_URL);
            return response.data;
        } catch (error: any) {
            const message = error.response?.data?.message || error.message;
            return thunkAPI.rejectWithValue(message);
        }
    }
);

// Create new supplier
export const createSupplier = createAsyncThunk(
    'suppliers/create',
    async (supplierData: {
        name: string;
        contact_person?: string;
        email?: string;
        phone?: string;
        address?: string;
    }, thunkAPI) => {
        try {
            const response = await axios.post(API_URL, supplierData);
            return response.data;
        } catch (error: any) {
            const message = error.response?.data?.message || error.message;
            return thunkAPI.rejectWithValue(message);
        }
    }
);

// Update supplier
export const updateSupplier = createAsyncThunk(
    'suppliers/update',
    async ({ id, supplierData }: {
        id: number;
        supplierData: {
            name: string;
            contact_person?: string;
            email?: string;
            phone?: string;
            address?: string;
        };
    }, thunkAPI) => {
        try {
            const response = await axios.put(`${API_URL}/${id}`, supplierData);
            return response.data;
        } catch (error: any) {
            const message = error.response?.data?.message || error.message;
            return thunkAPI.rejectWithValue(message);
        }
    }
);

// Delete supplier
export const deleteSupplier = createAsyncThunk(
    'suppliers/delete',
    async (id: number, thunkAPI) => {
        try {
            await axios.delete(`${API_URL}/${id}`);
            return id;
        } catch (error: any) {
            const message = error.response?.data?.message || error.message;
            return thunkAPI.rejectWithValue(message);
        }
    }
);

export const supplierSlice = createSlice({
    name: 'suppliers',
    initialState,
    reducers: {
        reset: (state) => {
            state.isLoading = false;
            state.isError = false;
            state.isSuccess = false;
            state.message = '';
        },
    },
    extraReducers: (builder) => {
        builder
            // Get suppliers
            .addCase(getSuppliers.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getSuppliers.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.suppliers = action.payload;
            })
            .addCase(getSuppliers.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload as string;
            })
            // Create supplier
            .addCase(createSupplier.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(createSupplier.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.suppliers.push(action.payload);
            })
            .addCase(createSupplier.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload as string;
            })
            // Update supplier
            .addCase(updateSupplier.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(updateSupplier.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                const index = state.suppliers.findIndex((s) => s.id === action.payload.id);
                if (index !== -1) {
                    state.suppliers[index] = action.payload;
                }
            })
            .addCase(updateSupplier.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload as string;
            })
            // Delete supplier
            .addCase(deleteSupplier.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(deleteSupplier.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.suppliers = state.suppliers.filter((s) => s.id !== action.payload);
            })
            .addCase(deleteSupplier.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload as string;
            });
    },
});

export const { reset } = supplierSlice.actions;
export default supplierSlice.reducer;
