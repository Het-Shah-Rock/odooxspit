import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from './config/db';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

import authRoutes from './routes/authRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import productRoutes from './routes/productRoutes';
import transactionRoutes from './routes/transactionRoutes';
import supplierRoutes from './routes/supplierRoutes';
import reportsRoutes from './routes/reportsRoutes';
import locationsRoutes from './routes/locationsRoutes';
import stockMovesRoutes from './routes/stockMovesRoutes';
import receiptsRoutes from './routes/receiptsRoutes';
import deliveriesRoutes from './routes/deliveriesRoutes';
import transfersRoutes from './routes/transfersRoutes';

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/products', productRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/locations', locationsRoutes);
app.use('/api/stock-moves', stockMovesRoutes);
app.use('/api/receipts', receiptsRoutes);
app.use('/api/deliveries', deliveriesRoutes);
app.use('/api/transfers', transfersRoutes);





app.get('/', (req, res) => {
    res.send('StockMaster API is running');
});

app.get('/health', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');
        res.json({ status: 'ok', time: result.rows[0].now });
    } catch (err: any) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
