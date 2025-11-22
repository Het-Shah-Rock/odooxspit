import { pool } from './config/db';

async function initDeliveries() {
    try {
        console.log('Creating deliveries tables...');

        // Create deliveries table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS deliveries (
                id SERIAL PRIMARY KEY,
                delivery_number VARCHAR(100) UNIQUE NOT NULL,
                customer_name VARCHAR(255),
                customer_address TEXT,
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

        console.log('✓ Deliveries table created');

        // Create delivery_lines table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS delivery_lines (
                id SERIAL PRIMARY KEY,
                delivery_id INTEGER REFERENCES deliveries(id) ON DELETE CASCADE,
                product_id INTEGER REFERENCES products(id),
                quantity_ordered DECIMAL(10, 2) NOT NULL,
                quantity_done DECIMAL(10, 2) DEFAULT 0,
                uom VARCHAR(50),
                stock_move_id INTEGER REFERENCES stock_moves(id)
            );
        `);

        console.log('✓ Delivery lines table created');
        console.log('Deliveries tables initialized successfully!');

        process.exit(0);
    } catch (err) {
        console.error('Error initializing deliveries:', err);
        process.exit(1);
    }
}

initDeliveries();
