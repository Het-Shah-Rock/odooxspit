import { pool } from './config/db';

const initTransactions = async () => {
    try {
        // Create transactions table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS transactions (
                id SERIAL PRIMARY KEY,
                product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
                type VARCHAR(20) NOT NULL CHECK (type IN ('purchase', 'sale', 'adjustment')),
                quantity INTEGER NOT NULL,
                unit_price DECIMAL(10,2),
                total_amount DECIMAL(10,2),
                notes TEXT,
                created_at TIMESTAMP DEFAULT NOW()
            )
        `);

        console.log('Transactions table created successfully');

        // Insert sample transactions
        await pool.query(`
            INSERT INTO transactions (product_id, type, quantity, unit_price, total_amount, notes)
            VALUES 
                (1, 'purchase', 50, 999.99, 49999.50, 'Initial stock purchase'),
                (2, 'purchase', 100, 15.99, 1599.00, 'Bulk order'),
                (1, 'sale', 5, 1099.99, 5499.95, 'Customer order #1001'),
                (3, 'purchase', 200, 29.99, 5998.00, 'Restocking'),
                (2, 'sale', 10, 19.99, 199.90, 'Online sale')
            ON CONFLICT DO NOTHING
        `);

        console.log('Sample transactions inserted');
        process.exit(0);
    } catch (err: any) {
        console.error('Error initializing transactions:', err.message);
        process.exit(1);
    }
};

initTransactions();
