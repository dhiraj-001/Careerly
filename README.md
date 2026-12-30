# Careerly — Job, Internship & Exam Tracker

**Careerly** is a full-stack personal career management application for tracking saved job/internship opportunities, submitted applications, future company watchlists, applied exams, interviews, reminders, notes, and quick-access career links/resumes.

The repository is organized into independent **frontend** and **backend** projects:

- **[frontend/](./frontend/README.md)** — React Native (Expo SDK 58) mobile app with a minimal light/dark glassmorphism UI, persistent login, biometric lock, and local notifications.
- **[backend/](./backend/README.md)** — Node.js + Express + MongoDB/Mongoose REST API (configured for Render + MongoDB Atlas).
- **[backend-worker/](./backend-worker/README.md)** — Serverless Cloudflare Workers (Hono + Cloudflare D1) backend implementing the exact same `/api/v1/*` contract with zero cold starts and a MongoDB-to-D1 migration script.

---

## Core Features

- **Saved Opportunities vs. Applications**: Save job/internship ads (`SAVED`, `PLANNED`, `READY_TO_APPLY`) without automatically marking them as applied; convert to an `Application` only when you explicitly apply.
- **Company Watchlist**: Track companies expected to announce openings in the future—even before an advertisement exists—with a dedicated **Watchlist** tab inside Opportunities.
- **Applied Exams**: Track exams you have applied for, exam dates, registration numbers, syllabus topics, and preparation notes.
- **Links & Resumes (Career Vault)**: Store GitHub, LinkedIn, portfolio, and Google Drive resume links with 1-tap copy and open/download.
- **Reminders & Local Notifications**: Standalone or linked reminders where past-due items remain `PENDING` until explicitly completed or dismissed, synced to local device notifications (`expo-notifications`).
- **Interviews & Notes**: Track interview rounds, meeting links, and notes linked to opportunities, applications, or general prep.
- **Security & Auth**: JWT access + rotating refresh tokens, SecureStore token persistence, and optional Fingerprint / Biometric app lock (`expo-local-authentication`).

---

## Repository Structure

```text
job_tracker/
├── frontend/               # React Native (Expo SDK 58) mobile app
│   ├── assets/             # App icons, adaptive icon, splash screen, favicon
│   ├── src/
│   │   ├── api/            # Axios client + feature API modules
│   │   ├── components/     # GlassCard, GlassTabBar, cards, form fields, sheets
│   │   ├── constants/      # Theme tokens (light/dark) & enums
│   │   ├── context/        # AuthContext (session + biometrics) & ThemeContext
│   │   ├── hooks/          # Debounce, reduced motion, notification sync
│   │   ├── navigation/     # AuthStack, MainTabs, AppStack, BiometricLock
│   │   ├── screens/        # Home, Opportunities, Applications, Reminders, Exams, Vault, etc.
│   │   └── services/       # SecureStore, biometricService, notificationService
│   ├── tests/              # Jest + React Native Testing Library suites
│   ├── app.json
│   └── eas.json
├── backend/                # Node.js + Express + MongoDB/Mongoose REST API
│   ├── docs/               # API.md & openapi.json
│   ├── src/                # Config, middleware, utils, feature modules
│   ├── tests/              # Vitest + Supertest integration suites
│   └── render.yaml
├── backend-worker/         # Cloudflare Workers (Hono + D1) serverless backend
│   ├── migrations/         # D1 SQLite schema
│   ├── scripts/            # MongoDB -> D1 zero-data-loss migration script
│   ├── src/                # Hono routes, auth, D1 mappers
│   ├── tests/              # Node test runner + in-memory SQLite tests
│   └── wrangler.toml
├── render.yaml             # Render Blueprint pointing to backend/
└── README.md
```

---

## Quick Start

### 1. Backend (Node.js + Express + MongoDB)

```bash
cd backend
cp .env.example .env
# Set MONGODB_URI, JWT_ACCESS_SECRET, and JWT_REFRESH_SECRET in .env
npm install
npm run dev
```

- Health check: `GET http://localhost:5000/health`
- API base URL: `http://localhost:5000/api/v1`
- Full API reference: [backend/docs/API.md](./backend/docs/API.md)

### 2. Backend Alternative (Cloudflare Workers + D1)

```bash
cd backend-worker
npm install
npx wrangler login
npm run db:migrate:remote
npm run deploy
```

See [backend-worker/README.md](./backend-worker/README.md) for migrating existing MongoDB data into D1 without data loss.

### 3. Frontend (Expo Mobile App)

```bash
cd frontend
cp .env.example .env
# Set EXPO_PUBLIC_API_BASE_URL (e.g. http://10.0.2.2:5000/api/v1 or your deployed Worker/Render URL)
npm install
npm start
```

Build an Android APK in the cloud with EAS:

```bash
cd frontend
EAS_NO_VCS=1 eas build -p android --profile preview
```

---

## Running Tests

| Project | Command | Framework |
| --- | --- | --- |
| **Backend (Express)** | `cd backend && npm run lint && npm test` | ESLint + Vitest + Supertest + `mongodb-memory-server` |
| **Backend (Worker)** | `cd backend-worker && npm test` | Node Test Runner + `node:sqlite` |
| **Frontend (Expo)** | `cd frontend && npm test` | Jest + React Native Testing Library |
