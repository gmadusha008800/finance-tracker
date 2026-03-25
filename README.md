# 💰 FinanceTracker

A personal finance tracking application to help you understand spending habits and make smarter financial decisions.

## Features

- **User Authentication** — Secure register/login with JWT tokens
- **Transaction Management** — Add, edit, delete income & expense records
- **Smart Categories** — 16 default categories (food, transport, bills, etc.) + custom categories
- **Monthly Budget** — Set income, spending budget, and savings targets
- **Overview Page** — Current month stats, budget usage, category breakdown
- **Dashboard** — Bar charts, doughnut charts, line charts with historical trends
- **Mobile Responsive** — Works perfectly on smartphones

## Tech Stack

| Layer     | Technology              |
|-----------|-------------------------|
| Frontend  | React.js + Vite         |
| Styling   | Tailwind CSS            |
| Charts    | Chart.js + react-chartjs-2 |
| Backend   | Node.js + Express       |
| Database  | PostgreSQL (Supabase)   |
| Auth      | JWT (jsonwebtoken)      |
| Hosting   | Vercel (FE) + Render (BE) |

## Project Structure

```
/
├── frontend/       # React.js app (deploy to Vercel)
└── backend/        # Node.js API (deploy to Render)
```

## Local Setup

### Prerequisites

- Node.js >= 18
- A Supabase account with a PostgreSQL database

### 1. Database Setup

1. Go to [Supabase](https://supabase.com) and open your project
2. Navigate to **SQL Editor**
3. Paste and run the contents of `backend/db/schema.sql`

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your Supabase DATABASE_URL and JWT_SECRET
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env — set VITE_API_URL=http://localhost:5000/api
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## Environment Variables

### Backend (`backend/.env`)
```
PORT=5000
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d
FRONTEND_URL=https://your-app.vercel.app
NODE_ENV=production
```

### Frontend (`frontend/.env`)
```
VITE_API_URL=https://your-backend.onrender.com/api
```

## Deployment

See the deployment guide below for Supabase + Render + Vercel.

### Deploy Backend to Render
1. Create a new **Web Service** on Render
2. Connect your GitHub repo, select the `backend` folder as root
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables from `backend/.env.example`

### Deploy Frontend to Vercel
1. Import your GitHub repo on Vercel
2. Set **Root Directory** to `frontend`
3. Add environment variable: `VITE_API_URL=https://your-backend.onrender.com/api`
4. Deploy!

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/transactions` | List transactions |
| POST | `/api/transactions` | Create transaction |
| PUT | `/api/transactions/:id` | Update transaction |
| DELETE | `/api/transactions/:id` | Delete transaction |
| GET | `/api/categories` | List categories |
| POST | `/api/categories` | Create category |
| GET | `/api/budget` | Get budget settings |
| PUT | `/api/budget` | Update budget settings |
| GET | `/api/summary/monthly` | Monthly summary |
| GET | `/api/summary/trends` | 6-month trends |
| GET | `/api/summary/yearly` | Yearly breakdown |
