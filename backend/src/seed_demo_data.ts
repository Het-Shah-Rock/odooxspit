import { pool } from './config/db';
import dotenv from 'dotenv';

dotenv.config();

async function seedDemoData() {
    console.log('🌱 Starting demo data seeding...\n');

    try {
        // 1. Create additional suppliers
        console.log('📦 Creating suppliers...');
        const suppliers = [
            { name: 'Global Steel Corp', email: 'sales@globalsteel.com', phone: '555-0101', address: '123 Industrial Ave' },
            { name: 'Tech Components Ltd', email: 'orders@techcomp.com', phone: '555-0102', address: '456 Tech Park' },
            { name: 'Premium Materials Inc', email: 'info@premiummaterials.com', phone: '555-0103', address: '789 Supply St' },
            { name: 'Quality Parts Co', email: 'contact@qualityparts.com', phone: '555-0104', address: '321 Parts Blvd' },
        ];

        for (const supplier of suppliers) {
            const existing = await pool.query('SELECT id FROM suppliers WHERE email = $1', [supplier.email]);
            if (existing.rows.length === 0) {
                await pool.query(
                    `INSERT INTO suppliers (name, email, phone, address) VALUES ($1, $2, $3, $4)`,
                    [supplier.name, supplier.email, supplier.phone, supplier.address]
                );
            }
        }
        console.log('✓ Suppliers created\n');

        // 2. Get supplier IDs
        const suppliersResult = await pool.query('SELECT id FROM suppliers LIMIT 4');
        const supplierIds = suppliersResult.rows.map(r => r.id);

        // 3. Create additional products with SKU and UoM
        console.log('📦 Creating products...');
        const products = [
            { name: 'Steel Rods 10mm', category: 'Raw Materials', price: 25.50, quantity: 500, uom: 'Kg', barcode: 'BAR001' },
            { name: 'Aluminum Sheets', category: 'Raw Materials', price: 45.00, quantity: 200, uom: 'Sheets', barcode: 'BAR002' },
            { name: 'Copper Wire 2mm', category: 'Raw Materials', price: 15.75, quantity: 1000, uom: 'Meters', barcode: 'BAR003' },
            { name: 'Plastic Pellets', category: 'Raw Materials', price: 8.50, quantity: 2000, uom: 'Kg', barcode: 'BAR004' },
            { name: 'LED Bulbs 9W', category: 'Electronics', price: 3.99, quantity: 500, uom: 'Units', barcode: 'BAR005' },
            { name: 'Circuit Boards', category: 'Electronics', price: 12.50, quantity: 300, uom: 'Units', barcode: 'BAR006' },
            { name: 'Resistors 100Ω', category: 'Electronics', price: 0.05, quantity: 5000, uom: 'Units', barcode: 'BAR007' },
            { name: 'Capacitors 10µF', category: 'Electronics', price: 0.15, quantity: 3000, uom: 'Units', barcode: 'BAR008' },
            { name: 'Hydraulic Oil', category: 'Fluids', price: 35.00, quantity: 100, uom: 'Liters', barcode: 'BAR009' },
            { name: 'Cutting Oil', category: 'Fluids', price: 28.00, quantity: 150, uom: 'Liters', barcode: 'BAR010' },
            { name: 'Welding Rods', category: 'Tools', price: 18.50, quantity: 400, uom: 'Kg', barcode: 'BAR011' },
            { name: 'Drill Bits Set', category: 'Tools', price: 45.00, quantity: 80, uom: 'Sets', barcode: 'BAR012' },
            { name: 'Safety Helmets', category: 'Safety', price: 25.00, quantity: 200, uom: 'Units', barcode: 'BAR013' },
            { name: 'Safety Gloves', category: 'Safety', price: 8.50, quantity: 500, uom: 'Pairs', barcode: 'BAR014' },
            { name: 'Industrial Tape', category: 'Supplies', price: 5.50, quantity: 300, uom: 'Rolls', barcode: 'BAR015' },
        ];

        let productIds = [];
        for (let i = 0; i < products.length; i++) {
            const product = products[i];
            const supplierId = supplierIds[i % supplierIds.length];

            // Check if product already exists
            const existing = await pool.query('SELECT id FROM products WHERE name = $1', [product.name]);
            if (existing.rows.length === 0) {
                const result = await pool.query(
                    `INSERT INTO products (name, category, price, quantity, supplier_id, uom, barcode) 
                     VALUES ($1, $2, $3, $4, $5, $6, $7) 
                     RETURNING id`,
                    [product.name, product.category, product.price, product.quantity, supplierId, product.uom, product.barcode]
                );
                productIds.push(result.rows[0].id);
            } else {
                productIds.push(existing.rows[0].id);
            }
        }
        console.log(`✓ ${products.length} products created\n`);

        // 4. Update stock_quants for new products
        console.log('📊 Updating stock quantities...');
        const stockLocation = await pool.query(`SELECT id FROM locations WHERE name = 'Stock' LIMIT 1`);
        const stockLocationId = stockLocation.rows[0].id;

        for (let i = 0; i < productIds.length; i++) {
            const existing = await pool.query(
                'SELECT id FROM stock_quants WHERE product_id = $1 AND location_id = $2',
                [productIds[i], stockLocationId]
            );

            if (existing.rows.length === 0) {
                await pool.query(
                    `INSERT INTO stock_quants (product_id, location_id, quantity, reserved_quantity)
                     VALUES ($1, $2, $3, 0)`,
                    [productIds[i], stockLocationId, products[i].quantity]
                );
            }
        }
        console.log('✓ Stock quantities updated\n');

        console.log('✅ Demo data seeding completed successfully!\n');
        console.log('📊 Summary:');
        console.log(`   - ${suppliers.length} suppliers`);
        console.log(`   - ${products.length} products`);
        console.log(`   - Stock quantities initialized\n`);

    } catch (error) {
        console.error('❌ Error seeding demo data:', error);
        throw error;
    } finally {
        await pool.end();
    }
}

seedDemoData();
