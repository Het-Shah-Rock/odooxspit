import { pool } from './config/db';

const createProductsTable = async () => {
    try {
        await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 0,
        price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        category VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
        console.log('Products table created successfully');

        // Seed data
        const count = await pool.query('SELECT COUNT(*) FROM products');
        if (parseInt(count.rows[0].count) === 0) {
            await pool.query(`
        INSERT INTO products (name, quantity, price, category) VALUES
        ('Laptop', 50, 999.99, 'Electronics'),
        ('Mouse', 200, 29.99, 'Electronics'),
        ('Keyboard', 150, 59.99, 'Electronics'),
        ('Monitor', 80, 199.99, 'Electronics'),
        ('Chair', 30, 149.99, 'Furniture'),
        ('Desk', 20, 299.99, 'Furniture')
      `);
            console.log('Seeded initial products');
        }

        process.exit(0);
    } catch (err) {
        console.error('Error creating products table:', err);
        process.exit(1);
    }
};

createProductsTable();
