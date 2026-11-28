# StockMaster POS

Modern Point of Sale & Inventory Management system for retail, supermarkets, hardware, restaurants, pharmacies, and more.

## Stack
- **Backend:** Node.js + Express + Prisma 7 + PostgreSQL (Neon)
- **Frontend:** React + Vite + Tailwind CSS + TanStack Query
- **Auth:** JWT (access + refresh)
- **Hosting:** Render (free tier)

## Live URLs
- Frontend: https://stockmaster-web.onrender.com
- API: https://stockmaster-api.onrender.com/api
- Health: https://stockmaster-api.onrender.com/api/health

## Local Development

```bash
# Backend
cd backend
npm install
npx prisma migrate dev
npm run prisma:seed
npm run dev

# Frontend (separate terminal)
cd frontend
npm install
npm run dev