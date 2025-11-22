import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_URL = 'http://localhost:3000/api/transactions';

interface Transaction {
    id: number;
    product_id: number;
    product_name: string;
    product_category: string;
    type: 'purchase' | 'sale' | 'adjustment';
    quantity: number;
    unit_price: number | null;
    total_amount: number | null;
    notes: string | null;
    created_at: string;
}

interface TransactionState {
    transactions: Transaction[];
    isLoading: boolean;
    isError: boolean;
    isSuccess: boolean;
    message: string;
}

const initialState: TransactionState = {
    transactions: [],
    isLoading: false,
    isError: false,
    isSuccess: false,
    message: '',
};

// Get all transactions
export const getTransactions = createAsyncThunk(
    'transactions/getAll',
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

// Create new transaction
export const createTransaction = createAsyncThunk(
    'transactions/create',
    async (transactionData: {
        product_id: number;
        type: string;
        quantity: number;
        unit_price?: number;
        notes?: string;
    }, thunkAPI) => {
        try {
            const response = await axios.post(API_URL, transactionData);
            return response.data;
        } catch (error: any) {
            const message = error.response?.data?.message || error.message;
            return thunkAPI.rejectWithValue(message);
        }
    }
);

// Delete transaction
export const deleteTransaction = createAsyncThunk(
    'transactions/delete',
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

export const transactionSlice = createSlice({
    name: 'transactions',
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
            // Get transactions
            .addCase(getTransactions.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getTransactions.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.transactions = action.payload;
            })
            .addCase(getTransactions.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload as string;
            })
            // Create transaction
            .addCase(createTransaction.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(createTransaction.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.transactions.unshift(action.payload);
            })
            .addCase(createTransaction.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload as string;
            })
            // Delete transaction
            .addCase(deleteTransaction.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(deleteTransaction.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.transactions = state.transactions.filter(
                    (transaction) => transaction.id !== action.payload
                );
            })
            .addCase(deleteTransaction.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload as string;
            });
    },
});

export const { reset } = transactionSlice.actions;
export default transactionSlice.reducer;
