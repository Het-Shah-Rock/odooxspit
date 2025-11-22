import { pool } from './config/db';

async function initStockMoves() {
    try {
        console.log('Creating stock_moves table...');

        await pool.query(`
            CREATE TABLE IF NOT EXISTS stock_moves (
                id SERIAL PRIMARY KEY,
                product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
                source_location_id INTEGER REFERENCES locations(id),
                dest_location_id INTEGER REFERENCES locations(id),
                quantity DECIMAL(10, 2) NOT NULL,
                uom VARCHAR(50),
                state VARCHAR(50) DEFAULT 'draft',
                reference VARCHAR(255),
                reference_type VARCHAR(50),
                date_expected TIMESTAMP,
                date_done TIMESTAMP,
                created_by INTEGER,
                created_at TIMESTAMP DEFAULT NOW()
            );
        `);

        console.log('✓ Stock moves table created');
        console.log('Stock moves initialized successfully!');

        process.exit(0);
    } catch (err) {
        console.error('Error initializing stock moves:', err);
        process.exit(1);
    }
}

initStockMoves();
