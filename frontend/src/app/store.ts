import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import productReducer from '../features/products/productSlice';
import transactionReducer from '../features/transactions/transactionSlice';
import supplierReducer from '../features/suppliers/supplierSlice';

export const store = configureStore({
    reducer: {
        auth: authReducer,
        products: productReducer,
        transactions: transactionReducer,
        suppliers: supplierReducer,
    },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
