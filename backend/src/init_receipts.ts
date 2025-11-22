import { pool } from './config/db';

async function initReceipts() {
    try {
        console.log('Creating receipts tables...');

        // Create receipts table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS receipts (
                id SERIAL PRIMARY KEY,
                receipt_number VARCHAR(100) UNIQUE NOT NULL,
                supplier_id INTEGER REFERENCES suppliers(id),
                source_location_id INTEGER REFERENCES locations(id),
                dest_location_id INTEGER REFERENCES locations(id),
                state VARCHAR(50) DEFAULT 'draft',
                scheduled_date TIMESTAMP,
                effective_date TIMESTAMP,
                notes TEXT,
                created_by INTEGER,
                created_at TIMESTAMP DEFAULT NOW()
            );
        `);

        console.log('✓ Receipts table created');

        // Create receipt_lines table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS receipt_lines (
                id SERIAL PRIMARY KEY,
                receipt_id INTEGER REFERENCES receipts(id) ON DELETE CASCADE,
                product_id INTEGER REFERENCES products(id),
                quantity_expected DECIMAL(10, 2) NOT NULL,
                quantity_received DECIMAL(10, 2) DEFAULT 0,
                uom VARCHAR(50),
                stock_move_id INTEGER REFERENCES stock_moves(id)
            );
        `);

        console.log('✓ Receipt lines table created');
        console.log('Receipts tables initialized successfully!');

        process.exit(0);
    } catch (err) {
        console.error('Error initializing receipts:', err);
        process.exit(1);
    }
}

initReceipts();
