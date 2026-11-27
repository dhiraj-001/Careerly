# Career Tracker Backend

A production-minded RESTful backend for **Career Tracker** — a personal **Job & Internship Tracker** built with Node.js, Express, MongoDB, and Mongoose.

Designed for personal use first, with multi-user data isolation, JWT access + rotating refresh tokens, and clean API contracts so a React web app or React Native mobile app can connect later without rewriting the backend.

## Core Features

- **Authentication & User Profile**: Registration, login, rotating hashed refresh tokens, logout, profile updates, password change, and per-user IANA timezone support (default `Asia/Kolkata`).
- **Opportunities (Saved Advertisements)**: Save job/internship postings without automatically creating applications. Supports unknown (`null`) deadlines, date-only deadline preservation, bookmarking, archiving, duplicate detection, search, filtering, sorting, pagination, and upcoming/overdue deadline queries.
- **Applications & History**: Track submitted applications linked to opportunities, full `statusHistory` audit trail, deliberate reapplication support (`POST /applications/:id/reapply`), automatic opportunity status sync to `APPLIED`, and conversion statistics.
- **Reminders**: Standalone or linked reminders (`CHECK_ADVERTISEMENT`, `APPLICATION_DEADLINE`, `PREPARE_APPLICATION`, `FOLLOW_UP`, `INTERVIEW`, `CUSTOM`). Past-due reminders remain `PENDING` and appear in `/overdue` until explicitly completed or dismissed.
- **Company Watchlist**: Record future expected advertisements (e.g., *"Check ABC Company's careers page on 15 December for summer internships"*) even before any job post exists.
- **Interviews & Notes**: Track interview rounds per application and structured notes (`OPPORTUNITY`, `APPLICATION`, `GENERAL`).
- **Dashboard Summary**: Aggregated user-scoped metrics, upcoming/overdue counts, and recent activity in a single endpoint.

## Prerequisites

- **Node.js**: v20+ LTS (tested on v24.18.0)
- **MongoDB**: Local MongoDB 6+/7+ or MongoDB Atlas URI (automated tests use `mongodb-memory-server`)

## Installation & Setup

1. Install dependencies:

```bash
npm install
```

2. Create your environment file from `.env.example`:

```bash
cp .env.example .env
```

3. Update `.env` with your MongoDB URI and strong random JWT secrets (minimum 16 characters each; 32+ recommended).

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `PORT` | No | `5000` | HTTP server port |
| `MONGODB_URI` | Yes | — | MongoDB connection string |
| `CLIENT_ORIGINS` | No | `http://localhost:3000,http://localhost:5173` | Comma-separated CORS allowlist (`*` forbidden in `production`) |
| `JWT_ACCESS_SECRET` | Yes | — | Secret for signing short-lived access tokens (min 16 chars) |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m` | Access token TTL |
| `JWT_REFRESH_SECRET` | Yes | — | Separate secret for signing refresh tokens (min 16 chars) |
| `JWT_REFRESH_EXPIRES_IN` | No | `7d` | Refresh token TTL |
| `DEFAULT_TIMEZONE` | No | `Asia/Kolkata` | Default IANA timezone for new users |
| `RATE_LIMIT_WINDOW_MS` | No | `900000` | Rate-limit window in milliseconds (15 min) |
| `RATE_LIMIT_MAX` | No | `200` | Max requests per IP per window on `/api/v1` |
| `AUTH_RATE_LIMIT_MAX` | No | `20` | Max requests per IP per window on auth endpoints |

## Running the Application

- **Development (auto-reload)**:
  ```bash
  npm run dev
  ```
- **Production**:
  ```bash
  NODE_ENV=production npm start
  ```
- **Health Check**:
  ```bash
  curl http://localhost:5000/health
  ```

## Running Tests & Linter

```bash
npm run lint
npm test
npm run test:watch
```

Tests run against an isolated in-memory MongoDB instance (`mongodb-memory-server`) and never touch development or production databases.

## Documentation

- Full API Reference: [docs/API.md](./docs/API.md)
- OpenAPI 3.0 Specification: [docs/openapi.json](./docs/openapi.json)

