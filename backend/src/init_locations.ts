import { pool } from './config/db';

async function initLocations() {
    try {
        console.log('Creating locations table...');

        // Create locations table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS locations (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                type VARCHAR(50) NOT NULL,
                parent_id INTEGER REFERENCES locations(id),
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT NOW()
            );
        `);

        console.log('✓ Locations table created');

        // Create stock_quants table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS stock_quants (
                id SERIAL PRIMARY KEY,
                product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
                location_id INTEGER REFERENCES locations(id) ON DELETE CASCADE,
                quantity DECIMAL(10, 2) NOT NULL DEFAULT 0,
                reserved_quantity DECIMAL(10, 2) DEFAULT 0,
                updated_at TIMESTAMP DEFAULT NOW(),
                UNIQUE(product_id, location_id)
            );
        `);

        console.log('✓ Stock quants table created');

        // Insert default locations
        const defaultLocations = [
            { name: 'Stock', type: 'warehouse', parent_id: null },
            { name: 'Suppliers', type: 'supplier', parent_id: null },
            { name: 'Customers', type: 'customer', parent_id: null },
            { name: 'Production', type: 'internal', parent_id: null },
            { name: 'Scrap', type: 'internal', parent_id: null },
        ];

        for (const loc of defaultLocations) {
            await pool.query(
                `INSERT INTO locations (name, type, parent_id) 
                 VALUES ($1, $2, $3) 
                 ON CONFLICT DO NOTHING`,
                [loc.name, loc.type, loc.parent_id]
            );
        }

        console.log('✓ Default locations created');

        // Migrate existing product quantities to stock_quants
        console.log('Migrating existing product quantities...');

        const stockLocationResult = await pool.query(
            `SELECT id FROM locations WHERE name = 'Stock' LIMIT 1`
        );
        const stockLocationId = stockLocationResult.rows[0].id;

        await pool.query(`
            INSERT INTO stock_quants (product_id, location_id, quantity)
            SELECT id, $1, quantity
            FROM products
            WHERE quantity > 0
            ON CONFLICT (product_id, location_id) 
            DO UPDATE SET quantity = EXCLUDED.quantity
        `, [stockLocationId]);

        console.log('✓ Migrated product quantities to stock_quants');
        console.log('Locations and stock quants initialized successfully!');

        process.exit(0);
    } catch (err) {
        console.error('Error initializing locations:', err);
        process.exit(1);
    }
}

initLocations();
