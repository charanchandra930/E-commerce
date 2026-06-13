# AuraCart | Premium Full-Stack E-Commerce Platform

A production-ready, feature-rich online shopping web application built with React, Node.js, Express, MongoDB, Socket.IO, and Tailwind CSS. Featuring full customer checkout workflows, secure JWT authentication, and an administrative control panel with analytical graphs.

---

## 🚀 Key Features

* **Authentication & Authorization**: Password hashing with `bcryptjs`, secure token exchanges with `JSON Web Tokens (JWT)`, protected routes, and administrator check middleware.
* **Product Catalog**: Advanced product listing supporting search queries (regex based), category filters, price bounds selectors, sorting, and full client-side paginator.
* **Shopping Cart & Checkout**: Interactive quantity selector, local-storage & database dual syncing, coupon discounts, shipping forms, and a secure payment gateway integration via Stripe.
* **Real-time Order Tracking**: WebSocket channels powered by `Socket.IO` updating delivery status progress bars dynamically without page reload.
* **Admin Dashboard**: Aggregated business metrics, sales breakdowns by category, and monthly revenue charts, alongside CRUD controls for inventory, orders, and user roles.
* **Advanced Perks**: Product ratings & reviews, coupon code creations, and customer wishlist toggles.

---

## 📁 Project Folder Structure

```
ecommerce-app/
├── backend/
│   ├── config/          # DB connection configurations
│   ├── controllers/     # API request controller logic handlers
│   ├── middleware/      # Auth security & error handling middlewares
│   ├── models/          # Mongoose collection schemas
│   ├── routes/          # Express route bindings
│   ├── utils/           # Nodemailer email and token helpers
│   ├── tests/           # Integration API tests (Jest + Supertest)
│   └── server.js        # Main server entrypoint (Socket.IO + Express)
│
└── frontend/
    ├── src/
    │   ├── components/  # Layouts and reusable widgets
    │   ├── context/     # Auth and Cart state Providers
    │   ├── layouts/     # Header/Footer shell templates
    │   ├── pages/       # Home, Shop, details, Admin pages, etc.
    │   ├── services/    # Axios client wrapper configuration
    │   ├── tests/       # React Testing Library unit tests
    │   ├── App.jsx      # Navigation routers mapping
    │   ├── index.css    # Custom glassmorphic styling directives
    │   └── main.jsx     # App mounting entry point
```

---

## 🛠️ Environment Variables Setup

### Backend Config (`backend/.env`)
Create a `.env` file inside the `backend/` directory:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ecommerce
JWT_SECRET=supersecretjwtkey123!
JWT_EXPIRE=30d
STRIPE_SECRET_KEY=sk_test_your_real_key_here
EMAIL_HOST=smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_USER=your_smtp_user
EMAIL_PASS=your_smtp_password
EMAIL_FROM=noreply@auracart.com
NODE_ENV=development
```

### Frontend Config (`frontend/.env`)
Create a `.env` file inside the `frontend/` directory:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## 📦 Installation & Getting Started

### 1. Database Requirement
Ensure you have MongoDB running locally (`mongodb://localhost:27017`) or supply a remote database URI via the `MONGODB_URI` environment variable.

### 2. Install & Start Backend
```bash
cd backend
npm install
npm run dev
```
*The server will boot on port `5000` and automatically seed sample products and discount coupons if the database is empty.*

### 3. Install & Start Frontend
```bash
cd frontend
npm install
npm run dev
```
*Open your browser and navigate to `http://localhost:5173`.*

---

## 🧪 Running Unit & Integration Tests

### Running Backend Tests (Jest + Supertest)
Backend tests run completely database-free using mocks.
```bash
cd backend
npm test
```

### Running Frontend Tests (Vitest + React Testing Library)
```bash
cd frontend
npm test
```

---

## 📖 API Documentation Reference

### Authentication Routes
* `POST /api/auth/register`: Create user account & initialize Cart.
* `POST /api/auth/login`: Authenticate email and return JWT.
* `GET /api/auth/profile`: Query current authenticated profile (Protected).
* `GET /api/auth/users`: List all platform user profiles (Admin Only).
* `PUT /api/auth/users/:id/role`: Toggle user role between Admin/User (Admin Only).
* `GET /api/auth/wishlist`: Retrieve user wishlist items (Protected).
* `POST /api/auth/wishlist`: Add or remove product from wishlist (Protected).

### Catalog Routes
* `GET /api/products`: Search and filter catalog inventory.
* `GET /api/products/:id`: Detail view of single item.
* `GET /api/products/categories`: Fetch unique categories list.
* `POST /api/products`: Create new catalog product (Admin Only).
* `PUT /api/products/:id`: Edit product detail properties (Admin Only).
* `DELETE /api/products/:id`: Remove product from database (Admin Only).
* `POST /api/products/:id/reviews`: Add rating and comment to product (Protected).

### Cart Routes
* `GET /api/cart`: Get current user cart details (Protected).
* `POST /api/cart/add`: Add items to cart (Protected).
* `PUT /api/cart/update`: Modify quantity bounds (Protected).
* `DELETE /api/cart/remove`: Remove item from cart array (Protected).

### Orders & Payments
* `POST /api/orders`: Submit new order, deplete stock, clear cart (Protected).
* `GET /api/orders/my-orders`: Retrieve customer order history (Protected).
* `GET /api/orders/:id`: Detailed view of single order (Owner/Admin Only).
* `POST /api/orders/payment-intent`: Fetch Stripe payment intent client secret (Protected).
* `GET /api/orders`: Query list of all platform orders (Admin Only).
* `PUT /api/orders/:id/status`: Shift fulfillment status (Admin Only, emits live Socket.IO update).
* `GET /api/orders/analytics/stats`: Return business revenue aggregate reports (Admin Only).

---

## ☁️ Deployment Guide

### Frontend Deployment (Vercel)
1. Push your code repository to GitHub/GitLab.
2. In Vercel, click "New Project" and select your repository.
3. Configure the Root Directory parameter to `frontend`.
4. Add Environment Variables:
   * `VITE_API_URL` (point to your deployed backend API URL, e.g. `https://your-backend.render.com/api`)
   * `VITE_SOCKET_URL` (point to your deployed backend URL, e.g. `https://your-backend.render.com`)
5. Click **Deploy**.

### Backend Deployment (Render / Railway)
1. In Render, select **New Web Service** and link your repository.
2. Configure settings:
   * **Root Directory**: `backend`
   * **Build Command**: `npm install`
   * **Start Command**: `npm start`
3. Add Environment Variables (including production `MONGODB_URI` Atlas connection string and `STRIPE_SECRET_KEY`).
4. Click **Deploy**.
