import { pool } from './config/db';

const initSuppliers = async () => {
    try {
        // Create suppliers table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS suppliers (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                contact_person VARCHAR(255),
                email VARCHAR(255),
                phone VARCHAR(50),
                address TEXT,
                created_at TIMESTAMP DEFAULT NOW()
            )
        `);

        console.log('Suppliers table created successfully');

        // Add supplier_id column to products table
        await pool.query(`
            ALTER TABLE products 
            ADD COLUMN IF NOT EXISTS supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL
        `);

        console.log('Added supplier_id to products table');

        // Insert sample suppliers
        await pool.query(`
            INSERT INTO suppliers (name, contact_person, email, phone, address)
            VALUES 
                ('Tech Supplies Inc', 'John Smith', 'john@techsupplies.com', '+1-555-0101', '123 Tech Street, San Francisco, CA 94105'),
                ('Global Electronics', 'Sarah Johnson', 'sarah@globalelec.com', '+1-555-0102', '456 Electronics Ave, New York, NY 10001'),
                ('Office Depot Pro', 'Mike Williams', 'mike@officedepot.com', '+1-555-0103', '789 Office Blvd, Chicago, IL 60601'),
                ('Hardware Solutions', 'Emily Brown', 'emily@hwsolutions.com', '+1-555-0104', '321 Hardware Lane, Austin, TX 78701')
            ON CONFLICT DO NOTHING
        `);

        console.log('Sample suppliers inserted');

        // Update existing products with supplier relationships
        await pool.query(`
            UPDATE products SET supplier_id = 1 WHERE id = 1;
            UPDATE products SET supplier_id = 2 WHERE id = 2;
            UPDATE products SET supplier_id = 1 WHERE id = 3;
        `);

        console.log('Updated products with supplier relationships');

        process.exit(0);
    } catch (err: any) {
        console.error('Error initializing suppliers:', err.message);
        process.exit(1);
    }
};

initSuppliers();
