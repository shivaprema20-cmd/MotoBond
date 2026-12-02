# Motobond Industries — Inventory Management System

A production-quality MERN stack Inventory Management System for **Motobond Industries**, a specialist automotive adhesive tape supplier to Tier 1 and Tier 2 automotive OEMs.

## Tech Stack

| Layer     | Technology                                                                     |
| --------- | ------------------------------------------------------------------------------ |
| Frontend  | React 18 (Vite 6), React Router 7, Tailwind CSS 4, Recharts, Axios, Lucide    |
| Backend   | Node.js, Express 4, Mongoose 8, Zod validation                                |
| Database  | MongoDB 7.x                                                                   |
| Testing   | Vitest, Supertest, mongodb-memory-server                                       |
| SEO       | react-helmet-async, JSON-LD, Open Graph, sitemap.xml, robots.txt              |

## Application Structure

| Section          | URL            | Description                                                        |
| ---------------- | -------------- | ------------------------------------------------------------------ |
| Landing Page     | `/`            | Company website with product categories, capabilities, enquiry form|
| Employee Portal  | `/employee/*`  | Inventory view, receive stock, tape cutting, stock history          |
| Admin Portal     | `/admin/*`     | Dashboard, product/vendor CRUD, low-stock alerts, adjustments       |

> No authentication is required — both portals are open entry points.

## Folder Structure

```
Softrate/
├── client/                      # React (Vite) frontend
│   ├── public/
│   │   ├── images/              # WebP placeholder images
│   │   ├── robots.txt
│   │   └── sitemap.xml
│   ├── src/
│   │   ├── api/                 # Axios client & API functions
│   │   ├── components/
│   │   │   ├── admin/           # Admin-only components (dashboard, CRUD)
│   │   │   ├── employee/        # Employee components (inventory, cutting)
│   │   │   ├── layout/          # PortalLayout (sidebar + mobile nav)
│   │   │   ├── seo/             # SeoHead (Helmet + JSON-LD)
│   │   │   └── ui/              # Reusable UI primitives
│   │   ├── hooks/               # useDebounce
│   │   ├── pages/               # LandingPage, EmployeePortal, AdminPortal
│   │   ├── utils/               # Formatting helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── .env.example
├── server/                      # Express API server
│   ├── src/
│   │   ├── config/              # env.js, db.js
│   │   ├── controllers/         # Route handlers
│   │   ├── middleware/           # errorHandler, validate, notFound, cacheHeaders
│   │   ├── models/              # Mongoose schemas (Product, Vendor, Roll, Transaction, Enquiry)
│   │   ├── routes/              # Express routers
│   │   ├── scripts/             # seed.js
│   │   ├── services/            # stockService.js (business logic)
│   │   ├── utils/               # ApiError, apiResponse, asyncHandler
│   │   ├── validators/          # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                   # Vitest tests
│   ├── package.json
│   └── .env.example
├── README.md
└── AI_USAGE.md
```

## Prerequisites

- **Node.js** 18+ (tested with 22.x)
- **MongoDB** 7.x — one of:
  - Local install (`mongod` on port 27017)
  - Docker: `docker run -d -p 27017:27017 --name motobond-mongo mongo:7`
  - [MongoDB Atlas](https://www.mongodb.com/atlas) free tier

## Setup

### 1. Clone & install dependencies

```bash
git clone <repo-url> Softrate && cd Softrate

# Install server dependencies
cd server && npm install && cd ..

# Install client dependencies
cd client && npm install && cd ..
```

### 2. Configure environment variables

```bash
# Server
cp server/.env.example server/.env
# Edit server/.env if your MongoDB URI differs from the default

# Client
cp client/.env.example client/.env
# Default values work for local development
```

**Server `.env` variables:**

| Variable       | Default                                             | Description               |
| -------------- | --------------------------------------------------- | ------------------------- |
| `PORT`         | `5000`                                              | API server port           |
| `NODE_ENV`     | `development`                                       | Environment               |
| `MONGODB_URI`  | `mongodb://127.0.0.1:27017/motobond_industries`     | MongoDB connection string |
| `CORS_ORIGIN`  | `http://localhost:5173`                              | Allowed CORS origins      |

**Client `.env` variables:**

| Variable                   | Default                            | Description                   |
| -------------------------- | ---------------------------------- | ----------------------------- |
| `VITE_API_BASE_URL`        | `https://motobond.onrender.com`        | Backend API base URL          |
| `VITE_GA_MEASUREMENT_ID`   | `G-XXXXXXXXXX`                     | Google Analytics 4 ID         |
| `VITE_GSC_VERIFICATION`    | (placeholder)                      | Search Console verification   |
| `VITE_SITE_URL`            | `https://motobondindustries.com`   | Canonical site URL            |

### 3. Seed the database

Ensure MongoDB is running, then:

```bash
cd server && npm run seed
```

This inserts:
- **208 products** across 8 tape categories with realistic SKUs (MB-DS-0001, MB-VH-0012, etc.)
- **12 vendors** with contact info
- **Multiple rolls per product** — some fully available, partially cut, consumed, and damaged
- **Low-stock products** to demonstrate alerts
- **Sample transactions** (RECEIPT, CUT, ADJUSTMENT, DAMAGE)
- **3 sample enquiries**

### 4. Run in development

```bash
# Terminal 1 — API server (port 5000)
cd server && npm run dev

# Terminal 2 — Vite dev server (port 5173)
cd client && npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### 5. Run tests

```bash
cd server && npm test
```

Tests use `mongodb-memory-server` (downloads a ~600 MB MongoDB binary on first run). Five tests cover the core stock receive/cut business logic with atomic concurrency validation.

### 6. Production build

```bash
cd client && npm run build    # outputs to client/dist/
```

## API Reference

All endpoints return `{ success: boolean, data: any, message: string }`.

Base URL: `https://motobond.onrender.com`

### Health

| Method | Endpoint       | Description      |
| ------ | -------------- | ---------------- |
| GET    | `/health`      | Health check     |

### Products

| Method | Endpoint               | Description                                    |
| ------ | ---------------------- | ---------------------------------------------- |
| GET    | `/products`            | List products (search, category, status, page)  |
| GET    | `/products/categories` | List distinct categories                        |
| GET    | `/products/:id`        | Product detail with roll stats                  |
| POST   | `/products`            | Create product                                  |
| PUT    | `/products/:id`        | Update product                                  |
| DELETE | `/products/:id`        | Soft-delete (deactivate) product                |

### Vendors

| Method | Endpoint          | Description                                    |
| ------ | ----------------- | ---------------------------------------------- |
| GET    | `/vendors`        | List vendors (search, page)                     |
| GET    | `/vendors/:id`    | Vendor detail with supply history               |
| POST   | `/vendors`        | Create vendor                                   |
| PUT    | `/vendors/:id`    | Update vendor                                   |
| DELETE | `/vendors/:id`    | Soft-delete (deactivate) vendor                 |

### Rolls

| Method | Endpoint  | Description                                     |
| ------ | --------- | ----------------------------------------------- |
| GET    | `/rolls`  | List rolls (product, status, page)               |

### Stock Operations

| Method | Endpoint         | Description                                     |
| ------ | ---------------- | ----------------------------------------------- |
| POST   | `/stock/receive` | Receive new rolls into inventory                 |
| POST   | `/stock/cut`     | Cut tape from a roll (atomic length deduction)   |
| POST   | `/stock/adjust`  | Adjust a roll's length (mandatory reason)        |
| POST   | `/stock/damage`  | Mark a roll as damaged                           |

### Transactions

| Method | Endpoint          | Description                                    |
| ------ | ----------------- | ---------------------------------------------- |
| GET    | `/transactions`   | List transactions (type, product, date range, page) |

### Dashboard

| Method | Endpoint              | Description                                 |
| ------ | --------------------- | ------------------------------------------- |
| GET    | `/dashboard/summary`  | KPIs, stock by category, 14-day movements   |

### Enquiries

| Method | Endpoint       | Description              |
| ------ | -------------- | ------------------------ |
| GET    | `/enquiries`   | List enquiries (page)    |
| POST   | `/enquiries`   | Submit contact enquiry   |

## Data Model

```
Product ──< Roll ──< Transaction
Vendor  ──< Roll
Product ──< Transaction
Enquiry (standalone)
```

- **Product**: name, sku (unique), category, widthMm, thickness, brand, standardRollLength, purchasePrice, sellingPrice, minStockLevel, isActive
- **Vendor**: name, contactPerson, phone, email, address, isActive
- **Roll**: rollId (unique, e.g. MB-DS-0001-0001), product (ref), vendor (ref), originalLength, remainingLength, unitCostPerMetre, status (AVAILABLE | CONSUMED | DAMAGED), receivedAt, purchaseRef
- **Transaction**: type (RECEIPT | CUT | ADJUSTMENT | DAMAGE), product, roll, vendor, quantity, lengthBefore, lengthAfter, note, createdAt
- **Enquiry**: name, email, phone, company, message, createdAt

## Business Rules

1. Every roll has a unique ID; remaining length is tracked per roll.
2. Cut length must be > 0 and ≤ roll's `remainingLength` — enforced client-side and server-side.
3. Tape cutting uses `findOneAndUpdate` with an atomic condition (`remainingLength >= cutLength`) to prevent concurrent over-deduction.
4. Rolls at 0 m are auto-marked CONSUMED; damaged rolls are excluded from available inventory.
5. Product availability (roll count, total metres, inventory value) is computed from AVAILABLE rolls via aggregation.
6. Low-stock: total available metres < product's `minStockLevel`.
7. Deactivated products retain history but are hidden from stock/cut dropdowns.

## Deployment

### Client → Vercel

1. Import the repo in [Vercel](https://vercel.com).
2. Set **Root Directory** to `client`.
3. Build command: `npm run build`, output: `dist`.
4. Add environment variables from `client/.env.example`.
5. Add a rewrite rule: `/* → /index.html` (for SPA routing).

### Server → Render

1. Create a new **Web Service** on [Render](https://render.com).
2. Set **Root Directory** to `server`.
3. Build command: `npm install`, start: `npm start`.
4. Add environment variables from `server/.env.example`.
5. Set `CORS_ORIGIN` to your Vercel domain.

### Database → MongoDB Atlas

1. Create a free M0 cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Whitelist the Render server's IP (or `0.0.0.0/0` for free tier).
3. Copy the connection string to `MONGODB_URI` in Render's env vars.
4. Run the seed script locally with the Atlas URI:
   ```bash
   MONGODB_URI="mongodb+srv://..." npm run seed
   ```

## License

Private — Motobond Industries.
