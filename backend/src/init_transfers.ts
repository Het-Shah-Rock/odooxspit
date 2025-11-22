import { pool } from './config/db';

async function initTransfers() {
    try {
        console.log('Creating transfers tables...');

        // Create transfers table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS transfers (
                id SERIAL PRIMARY KEY,
                transfer_number VARCHAR(100) UNIQUE NOT NULL,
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

        console.log('✓ Transfers table created');

        // Create transfer_lines table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS transfer_lines (
                id SERIAL PRIMARY KEY,
                transfer_id INTEGER REFERENCES transfers(id) ON DELETE CASCADE,
                product_id INTEGER REFERENCES products(id),
                quantity DECIMAL(10, 2) NOT NULL,
                uom VARCHAR(50),
                stock_move_id INTEGER REFERENCES stock_moves(id)
            );
        `);

        console.log('✓ Transfer lines table created');
        console.log('Transfers tables initialized successfully!');

        process.exit(0);
    } catch (err) {
        console.error('Error initializing transfers:', err);
        process.exit(1);
    }
}

initTransfers();
