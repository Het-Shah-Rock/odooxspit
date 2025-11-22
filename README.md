# StockMaster - Warehouse Management System

A comprehensive Odoo-style warehouse management system built with React, Node.js, Express, and PostgreSQL.

## 🚀 Features

### Core Inventory Management
- **Product Management** - Full CRUD with SKU, UoM, and barcode support
- **Multi-Location Tracking** - Track stock across multiple warehouses and locations
- **Stock Transactions** - Complete audit trail of all inventory movements
- **Supplier Management** - Manage supplier relationships and contacts

### Advanced Warehouse Operations
- **Receipts (Incoming Goods)** - Receive goods from suppliers with workflow (Draft → Confirm → Validate)
- **Deliveries (Outgoing Goods)** - Ship goods to customers with stock reservation
- **Internal Transfers** - Move stock between locations
- **Stock Ledger** - Complete movement history with filtering and CSV export

### Analytics & Reporting
- **Dashboard** - Real-time inventory statistics and charts
- **Reports** - Inventory value, stock movements, supplier performance
- **Low Stock Alerts** - Automatic alerts for products below threshold
- **CSV Export** - Export data for external analysis

## 🛠️ Tech Stack

**Frontend:**
- React 18 with TypeScript
- Vite for build tooling
- Ant Design UI components
- Redux Toolkit for state management
- Recharts for data visualization
- Axios for API calls

**Backend:**
- Node.js with Express
- TypeScript
- PostgreSQL database
- JWT authentication
- bcryptjs for password hashing

**Infrastructure:**
- Docker Compose for PostgreSQL
- RESTful API architecture

## 📋 Prerequisites

- Node.js (v16 or higher)
- Docker & Docker Compose
- npm or yarn

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd oodo
```

### 2. Start PostgreSQL Database
```bash
docker-compose up -d
```

### 3. Setup Backend
```bash
cd backend
npm install
npm run dev
```

The backend will run on `http://localhost:3000`

### 4. Setup Frontend
```bash
cd frontend
npm install
npm run dev
```

The frontend will run on `http://localhost:5173`

### 5. Initialize Database
```bash
cd backend
npx ts-node src/init_db.ts
npx ts-node src/enhance_products.ts
npx ts-node src/init_locations.ts
npx ts-node src/init_stock_moves.ts
npx ts-node src/init_receipts.ts
npx ts-node src/init_deliveries.ts
npx ts-node src/init_transfers.ts
```

### 6. (Optional) Load Demo Data
```bash
cd backend
npx ts-node src/seed_demo_data.ts
```

## 🔐 Environment Variables

Create a `.env` file in the `backend` directory:

```env
PORT=3000
DB_USER=user
DB_HOST=localhost
DB_NAME=stockmaster
DB_PASSWORD=password
DB_PORT=5432
JWT_SECRET=your-secret-key-here
```

## 📊 Database Schema

The system uses 13+ tables including:
- `users` - User authentication
- `products` - Product catalog with SKU, UoM, barcode
- `suppliers` - Supplier information
- `locations` - Warehouse locations
- `stock_quants` - Quantity per product per location
- `stock_moves` - Complete movement ledger
- `receipts` & `receipt_lines` - Incoming goods
- `deliveries` & `delivery_lines` - Outgoing goods
- `transfers` & `transfer_lines` - Internal movements
- `transactions` - Legacy transaction history

## 🎯 Key Workflows

### Receipt Workflow (Incoming Goods)
1. **Create** - Draft receipt with expected quantities
2. **Confirm** - Generate stock moves
3. **Validate** - Receive goods and update stock

### Delivery Workflow (Outgoing Goods)
1. **Create** - Draft delivery order
2. **Confirm** - Reserve stock and generate moves
3. **Validate** - Ship goods and update stock

### Transfer Workflow (Internal Movements)
1. **Create** - Draft transfer between locations
2. **Confirm** - Generate stock moves
3. **Validate** - Execute transfer and update both locations

## 📁 Project Structure

```
oodo/
├── backend/
│   ├── src/
│   │   ├── config/         # Database configuration
│   │   ├── controllers/    # API controllers
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Auth middleware
│   │   ├── init_*.ts       # Database initialization scripts
│   │   └── index.ts        # Server entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/           # Redux store
│   │   ├── components/    # Reusable components
│   │   ├── features/      # Redux slices
│   │   ├── layouts/       # Layout components
│   │   ├── pages/         # Page components
│   │   └── App.tsx        # App entry point
│   └── package.json
├── docker-compose.yml     # PostgreSQL setup
└── README.md
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Products
- `GET /api/products` - Get all products
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Locations
- `GET /api/locations` - Get all locations
- `POST /api/locations` - Create location
- `GET /api/locations/:id/stock` - Get stock in location

### Receipts
- `GET /api/receipts` - Get all receipts
- `POST /api/receipts` - Create receipt
- `POST /api/receipts/:id/confirm` - Confirm receipt
- `POST /api/receipts/:id/validate` - Validate and receive

### Deliveries
- `GET /api/deliveries` - Get all deliveries
- `POST /api/deliveries` - Create delivery
- `POST /api/deliveries/:id/confirm` - Confirm and reserve
- `POST /api/deliveries/:id/validate` - Validate and ship

### Transfers
- `GET /api/transfers` - Get all transfers
- `POST /api/transfers` - Create transfer
- `POST /api/transfers/:id/confirm` - Confirm transfer
- `POST /api/transfers/:id/validate` - Validate and move

### Stock Ledger
- `GET /api/stock-moves` - Get all movements (with filters)

## 🎨 UI Features

- **Odoo-Style Interface** - Professional, organized navigation
- **Responsive Design** - Works on desktop and tablet
- **Advanced Filtering** - Filter by product, location, state
- **Search Functionality** - Quick search across all pages
- **Status Badges** - Color-coded status indicators
- **CSV Export** - Export data for analysis

## 🧪 Testing

1. Navigate to `http://localhost:5173`
2. Register a new account or login
3. Explore the demo data
4. Test workflows:
   - Create a receipt and validate it
   - Create a delivery and ship it
   - Create a transfer between locations
   - View the stock ledger

## 📝 License

MIT License - feel free to use this project for learning or commercial purposes.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Contact

For questions or support, please open an issue on GitHub.

---

**Built with ❤️ using React, Node.js, and PostgreSQL**
