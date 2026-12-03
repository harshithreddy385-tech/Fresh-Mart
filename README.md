# FreshMart — Modern General-Store Delivery E-Commerce

A full-stack, responsive general-store delivery e-commerce platform built with **React + Tailwind CSS + Node.js + Express + PostgreSQL** (supports external PostgreSQL / Supabase via `DATABASE_URL`, and automatically uses embedded local PostgreSQL via PGlite when `DATABASE_URL` is left empty).

## Features
- **Categories:** Food, Groceries, Household, Cleaning, Gadgets, Clothing, Electronics, Personal Care, Beverages, Stationery.
- **Customer Experience:** Signup/Login, Password Reset, Profile & Address Management, Search/Filter/Sort, Interactive 3D Product Cards, Reviews, Persistent Cart & Wishlist, Coupons, Notifications.
- **Checkout & Payments:** Cash on Delivery (COD), Razorpay Checkout for UPI and cards with server-side signature verification, and a simulated payment flow for local testing.
- **Admin Dashboard:** Role-protected analytics & revenue charts, low-stock alerts, CRUD for products/categories/coupons/banners, order/delivery/payment/refund management, user management, and live store branding/theme customization.
- **Design:** Dark/Light mode, dynamic theme color picker, responsive mobile & desktop UI.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```
2. **Configure environment variables:**
   - Copy `server/.env.example` to `server/.env` and set a private `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `JWT_SECRET`.
   - To use **Supabase** or an external **PostgreSQL** server, set `DATABASE_URL=postgresql://...` in `server/.env`. Leave it empty for zero-config embedded PostgreSQL.
3. **Seed database:**
   ```bash
   npm run db:seed
   ```
4. **Run tests:**
   ```bash
   npm run test:server
   ```
5. **Run locally (two terminals):**
   ```bash
   npm run dev:server
   npm run dev:client
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`
