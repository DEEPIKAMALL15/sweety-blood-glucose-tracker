# Sweety – Blood Glucose Tracker

Sweety is a minimalist, full-stack blood glucose logbook built with React, Tailwind CSS, Node.js, Express, and PostgreSQL. It helps users record up to four daily readings (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`), monitor daily and monthly statistics, and visualize month-to-date glucose trends.

## Features & Tech Stack

- **Frontend (`client/`)**: React 19, Vite, Tailwind CSS v4, React Router, Axios, Lucide icons, and Recharts.
  - JWT authentication (`/login`, `/register`) with persistent `localStorage` session and automatic logout on `401` responses.
  - One-click demo credential autofill on the login screen.
  - Date-driven dashboard with side-by-side **Daily**, **Month-to-Date**, and **Previous Month** report cards.
  - Responsive **Month-to-Date Glucose Trend** `LineChart` (Recharts) with target-range reference bands and custom tooltips showing date, time slot, and `mg/dl` value.
  - Add, edit, and delete daily readings with client-side and server-side validation alerts.
- **Backend (`server/`)**: Node.js (ESM), Express, PostgreSQL (`pg`), `bcryptjs`, `jsonwebtoken`, `zod`, and `redis`.
  - Protected REST API separated cleanly into `src/app.js` (importable by Supertest) and `src/server.js`.
  - Strict user data isolation via JWT middleware (`req.user`).
  - Optional **Redis** caching (`reports:${userId}:${date}`, 10-minute TTL) with automatic cache invalidation on `POST`, `PUT`, and `DELETE`, falling back gracefully to PostgreSQL when `REDIS_URL` is omitted or unreachable.
- **Testing & Infrastructure**:
  - Jest + Supertest integration test suite (`server/tests/api.test.js`) covering auth isolation, all 5 validation rules, and report math.
  - Multi-container `docker-compose.yml` running `postgres:16-alpine`, `redis:7-alpine`, `server`, and `client` with healthchecks.

---

## Prerequisites

- **Node.js** `v20+` (tested on Node `v23` / `v24`) and **npm** `v10+`
- **PostgreSQL** `15+` (local instance, Docker, or hosted PostgreSQL such as Supabase/Neon)
- **Optional:** **Redis** `7+` (only required if you want caching enabled locally)
- **Optional:** **Docker Desktop** (for running everything via Docker Compose)

---

## Environment Setup

Copy the example environment files in both `server/` and `client/`:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

*(On macOS/Linux, use `cp` instead of `Copy-Item`.)*

### `server/.env`
```env
PORT=5000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sweety
# Optional dedicated database for tests:
# TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sweety_test
# Optional Redis cache (falls back to PostgreSQL when omitted):
# REDIS_URL=redis://localhost:6379
JWT_SECRET=replace-with-a-strong-random-secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

> **Supabase Note:** If connecting to Supabase, use the **Session pooler** URI (port `5432`, host `aws-0-<region>.pooler.supabase.com`) rather than the Direct connection (`db.<ref>.supabase.co`), as Direct connections are IPv6-only by default. URL-encode any special characters in your database password (for example, `@` → `%40`). `server/src/db/index.js` automatically enables SSL (`rejectUnauthorized: false`) for non-localhost `DATABASE_URL` hosts.

### `client/.env`
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Running Locally

1. **Install dependencies** from the repository root:
   ```bash
   npm install
   ```

2. **Create the PostgreSQL database** (if using a local Postgres instance):
   ```bash
   psql -U postgres -c "CREATE DATABASE sweety;"
   ```

3. **Run schema & seed data** (creates tables, clears existing rows, creates the demo user, and inserts 45 days of realistic readings across the last two months):
   ```bash
   npm run seed
   ```

4. **Start the backend API** (runs on `http://localhost:5000`):
   ```bash
   npm run dev:server
   ```

5. **Start the frontend client** in a second terminal (runs on `http://localhost:5173`):
   ```bash
   npm run dev:client
   ```

6. **Run the backend integration tests** (uses isolated `jest-*@sweety.test` accounts and cleans up only its own rows, leaving seeded development data intact):
   ```bash
   npm test
   ```

---

## Running with Docker

To boot PostgreSQL, Redis, the Express API, and the Nginx-served React client together with healthchecks:

```bash
docker compose up --build
```

- **Frontend:** `http://localhost:5173`
- **Backend Healthcheck:** `http://localhost:5000/api/health`
- **PostgreSQL:** `localhost:5432` (automatically initialized with `server/db/schema.sql`)
- **Redis:** `localhost:6379`

*(Optional)* Seed the containerized database after startup:

```bash
docker compose exec server npm run seed
```

---

## Demo Credentials

Use the **Fill demo credentials** button on `/login`, or sign in manually with:

- **Email:** `demo@sweety.com`
- **Password:** `Demo1234!`

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & database connectivity check |
| `POST` | `/api/auth/register` | Public | Register user (`name`, `email`, `password` min 6 chars) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return `{ token, user }` |
| `GET` | `/api/auth/me` | Bearer | Return authenticated user's profile |
| `GET` | `/api/readings` | Bearer | List readings (`?date=YYYY-MM-DD`, `?page=1&limit=20`) |
| `POST` | `/api/readings` | Bearer | Create reading (validates range, date, slot, max 4/day) |
| `PUT` | `/api/readings/:id` | Bearer | Update reading owned by `req.user.id` |
| `DELETE` | `/api/readings/:id` | Bearer | Delete reading owned by `req.user.id` |
| `GET` | `/api/reports` | Bearer | Return `daily`, `monthToDate` (+ `chartData`), and `previousMonth` reports (`?date=YYYY-MM-DD`) |

---

## Notes & Assumptions

- **Pure `DATE` Storage (No UTC Rollover Bugs):** `readings.reading_date` is stored as a PostgreSQL `DATE` (not `TIMESTAMP`) and selected via `TO_CHAR(reading_date, 'YYYY-MM-DD')`. Client date pickers and server date comparisons format local calendar dates as `YYYY-MM-DD` strings, avoiding timezone shifts where late-evening entries could otherwise roll onto the next or previous UTC day.
- **Defense-in-Depth Validation & Constraints:** Core rules—whole integer values between `40` and `600` mg/dl, valid slot enum, max 4 readings per day, no future dates, and one reading per `(user_id, reading_date, slot)`—are enforced in the React modal, Express validation layer, and PostgreSQL `CHECK`/`UNIQUE` constraints.
- **Graceful Redis Fallback:** If `REDIS_URL` is unset or Redis is unreachable, `server/src/cache/redis.js` logs a warning once and falls back directly to PostgreSQL without failing API requests.
- **What I Would Add Next:**
  - **Doctor–Patient RBAC:** Shareable read-only clinician links or role-based access (`patient` vs. `clinician`) with review notes.
  - **CSV & PDF Export:** One-click downloadable monthly glucose summaries formatted for endocrinologist visits.
  - **Personalized Target Ranges & Meal Tags:** Configurable fasting vs. post-prandial target thresholds, A1C estimation (GMI), and optional notes (carbs, insulin, exercise).
