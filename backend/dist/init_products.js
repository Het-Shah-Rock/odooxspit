"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./config/db");
const createProductsTable = () => __awaiter(void 0, void 0, void 0, function* () {
    try {
        yield db_1.pool.query(`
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
        const count = yield db_1.pool.query('SELECT COUNT(*) FROM products');
        if (parseInt(count.rows[0].count) === 0) {
            yield db_1.pool.query(`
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
    }
    catch (err) {
        console.error('Error creating products table:', err);
        process.exit(1);
    }
});
createProductsTable();
