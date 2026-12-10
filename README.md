# SnapURL

A full-stack URL shortener and click analytics web application built with React 19, Express 5, MongoDB, Redis, and BullMQ.

## Features

- **Instant URL Shortening:** Generate 7-character short codes (`nanoid`) for any `http://` or `https://` URL, with guest recent links persisted in `localStorage`.
- **Custom Slugs & Link Management:** Authenticated users can claim custom aliases (`2–40` alphanumeric, `-`, `_` characters), edit destination URLs or slugs without losing analytics, search/sort across all links, and delete links cleanly.
- **QR Code Export:** Generate scannable QR codes for any short link and download them as PNG files.
- **Click & Geo Analytics:** Track total clicks, unique visitors (by IP), 30-day daily click velocity, countries, cities, browsers, operating systems, and the 20 most recent clicks in interactive charts (`Recharts`).
- **Async Analytics & Caching:**
  - Redirects look up short codes from **Redis** cache (`24h` TTL) before falling back to **MongoDB**.
  - Click tracking is pushed asynchronously to a **BullMQ** queue (`click-analytics`), resolved offline with `geoip-lite` and `useragent`, and batch-flushed to MongoDB (`50` events or every `3s`), falling back to direct MongoDB writes if Redis is unavailable.
- **Adaptive Rate Limiting:** Per-IP rate limiting for redirects (`120/min`), link creation (`20/min`), API routes (`100/min`), and auth/OTP routes (`10/15min`), backed by Redis with automatic in-memory fallback.
- **Account & Security Flows:** HTTP-only JWT cookie authentication, profile name updates, password changes, OTP password reset (via Nodemailer locally or Vercel SMTP bridge in production), and full account deletion.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, TanStack Router, TanStack React Query, Redux Toolkit, Axios, Recharts, Lucide React, React Hot Toast |
| **Backend** | Node.js (ESM), Express 5, Mongoose 8 (MongoDB), ioredis, BullMQ, JWT (`jsonwebtoken`), `bcryptjs`, `nanoid`, `geoip-lite`, `useragent`, `express-rate-limit`, `rate-limit-redis`, Nodemailer |
| **Infra & CI** | Docker, Docker Compose (MongoDB 7, Redis 7, Nginx), GitHub Actions (`.github/workflows/ci.yml`), Vercel (`FRONTEND/vercel.json`) |

---

## Project Structure

```text
.
├── .github/workflows/ci.yml   # CI: frontend build, backend syntax check, Docker validation
├── BACKEND/
│   ├── app.js                 # Express server entrypoint & middleware wiring
│   ├── Dockerfile             # Production Node 22 Alpine image
│   └── src/
│       ├── config/            # Cookie options, MongoDB connection, Redis client
│       ├── controller/        # Auth, OTP, short URL, URL CRUD, user, and analytics handlers
│       ├── dao/               # MongoDB & Redis cache data-access layer
│       ├── middleware/        # JWT auth guard & adaptive Redis/memory rate limiters
│       ├── models/            # Mongoose schemas (User, shortUrl, Click)
│       ├── queues/            # BullMQ click-analytics producer queue
│       ├── routes/            # Express route definitions
│       ├── services/          # Auth & URL/slug validation services
│       ├── utils/             # Token helpers, email/OTP bridge, error classes
│       └── workers/           # BullMQ batched click-analytics worker
├── FRONTEND/
│   ├── Dockerfile             # Multi-stage Vite build + Nginx server
│   ├── nginx.conf             # Nginx SPA routing config
│   ├── vercel.json            # Vercel SPA rewrite rules (when root dir is FRONTEND)
│   ├── api/sendEmail.js       # Vercel serverless SMTP relay for OTP emails
│   └── src/
│       ├── api/               # Axios API wrappers
│       ├── components/        # UrlForm, AnalyticsModal, QrCodeModal, Auth forms, ModalDialog
│       ├── pages/             # HomePage, DashboardPage, AuthPage, ProfilePage, NotFoundPage
│       ├── routing/           # TanStack Router route tree & auth guards
│       ├── store/             # Redux Toolkit auth slice
│       └── utils/             # Axios instance & route auth loader
└── docker-compose.yml         # MongoDB, Redis, Backend, and Frontend services
```

---

## Environment Variables

### Backend (`BACKEND/.env`)

| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | Express server port | `3000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/url_shortener` |
| `REDIS_URL` | Redis connection string (optional; falls back cleanly if offline) | `redis://127.0.0.1:6379` |
| `JWT_SECRET` | Secret key for signing JWTs | `your_jwt_secret` |
| `FRONTEND_URL` | Allowed CORS origin & Vercel bridge base URL | `http://localhost:5173` |
| `EMAIL_USER` | Gmail/SMTP username for local OTP emails | `you@gmail.com` |
| `EMAIL_PASS` | App password for local OTP emails | `your_app_password` |
| `EMAIL_FROM` | Optional custom sender address | `"SnapURL" <you@gmail.com>` |
| `NODE_ENV` | Set to `production` in deployed environments | `development` |

### Frontend (`FRONTEND/.env`)

| Variable | Description | Default |
|---|---|---|
| `VITE_API_BASE_URL` | Backend API base URL for Axios requests | `http://localhost:3000` |
| `VITE_BACKEND_URL` | Base domain used when constructing clickable short links | `http://localhost:3000` |

---

## Running Locally

### Option 1: Node.js (Development)

1. **Install dependencies:**
   ```bash
   cd BACKEND && npm install
   cd ../FRONTEND && npm install
   ```

2. **Configure environment files:**
   Create `BACKEND/.env` and `FRONTEND/.env` using the variables listed above (ensure MongoDB is running; Redis is optional for local dev).

3. **Start the backend & frontend servers:**
   ```bash
   # Terminal 1 — Backend (http://localhost:3000)
   cd BACKEND
   npm run dev

   # Terminal 2 — Frontend (http://localhost:5173)
   cd FRONTEND
   npm run dev
   ```

### Option 2: Docker Compose

Runs MongoDB 7, Redis 7, the Express backend (`:3000`), and the Nginx-served frontend (`:5173`):

```bash
docker compose up --build
```

---

## API Overview

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/create` | Optional | Shorten a URL (supports optional custom `slug` when signed in) |
| `GET` | `/:id` | Public | Redirect to target URL and record click telemetry |
| `POST` | `/api/auth/register` | Public | Register user and set `accessToken` cookie |
| `POST` | `/api/auth/login` | Public | Sign in and set `accessToken` cookie |
| `GET` | `/api/auth/logout` | Public | Clear `accessToken` cookie |
| `GET` | `/api/auth/session` | Public | Non-failing session check (`{ authenticated, user }`) |
| `GET` | `/api/auth/me` | Required | Return current authenticated user |
| `POST` | `/api/auth/forgot-password` | Public | Send 6-digit password reset OTP |
| `POST` | `/api/auth/reset-password` | Public | Verify OTP and reset password |
| `GET` | `/api/user/urls/paginated` | Required | Paginated user links (`page`, `limit`, `search`, `sort`) + account totals |
| `PUT` | `/api/url/:id` | Required | Update destination URL and/or custom slug |
| `DELETE` | `/api/url/:id` | Required | Delete link, associated click records, and cached entries |
| `GET` | `/api/analytics/:id` | Required | Aggregated click, geo, browser, OS, and recent activity data |
| `PUT` | `/api/user/profile` | Required | Update user display name |
| `PUT` | `/api/user/change-password` | Required | Change account password |
| `DELETE` | `/api/user/account` | Required | Permanently delete user account, links, and click records |
