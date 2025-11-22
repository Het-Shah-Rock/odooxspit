import { pool } from './config/db';

async function enhanceProducts() {
    try {
        console.log('Enhancing products table...');

        // Add new columns to products table
        await pool.query(`
            ALTER TABLE products 
            ADD COLUMN IF NOT EXISTS sku VARCHAR(100) UNIQUE,
            ADD COLUMN IF NOT EXISTS uom VARCHAR(50) DEFAULT 'Units',
            ADD COLUMN IF NOT EXISTS barcode VARCHAR(100);
        `);

        console.log('✓ Added SKU, UoM, and barcode columns to products');

        // Update existing products with SKU
        await pool.query(`
            UPDATE products 
            SET sku = 'SKU-' || LPAD(id::text, 5, '0')
            WHERE sku IS NULL;
        `);

        console.log('✓ Generated SKUs for existing products');
        console.log('Products table enhanced successfully!');

        process.exit(0);
    } catch (err) {
        console.error('Error enhancing products:', err);
        process.exit(1);
    }
}

enhanceProducts();
