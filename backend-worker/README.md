# Careerly Backend — Cloudflare Workers + D1

Serverless Cloudflare Workers (Hono + Cloudflare D1 SQLite) backend implementing the exact `/api/v1/*` API contract for the **Careerly** mobile app with **zero cold starts** and **zero data loss** migration from MongoDB Atlas.

## Step-by-Step Migration & Deployment

### 1. Install Dependencies & Login to Cloudflare
```bash
cd backend-worker
npm install
npx wrangler login
```

### 2. Create Your D1 Database & Apply Schema
```bash
npx wrangler d1 create careerly_db
```
Copy the printed `database_id` into `backend-worker/wrangler.toml` (replacing `REPLACE_WITH_YOUR_D1_DATABASE_ID`).

Then initialize the tables in D1:
```bash
npm run db:migrate:remote
```

### 3. Migrate Existing Data from MongoDB Atlas (No Data Loss)
This reads your existing `MONGODB_URI` from `../backend/.env` (or `MONGODB_URI=...`), exports all users (including existing bcrypt password hashes!), opportunities, applications, reminders, watches, interviews, notes, exams, and vault items into `migration_data.sql` while preserving all IDs:
```bash
npm run migrate:mongo
npx wrangler d1 execute careerly_db --remote --file=./migration_data.sql
```
*(Delete `migration_data.sql` after importing—it is gitignored.)*

### 4. Set JWT Secrets & Deploy Worker
```bash
npx wrangler secret put JWT_ACCESS_SECRET
npx wrangler secret put JWT_REFRESH_SECRET
npm run deploy
```

### 5. Point Careerly Mobile App to Your Worker
In `frontend/.env` and `frontend/eas.json`, update `EXPO_PUBLIC_API_BASE_URL` to your deployed Worker URL:
```env
EXPO_PUBLIC_API_BASE_URL=https://careerly-api.<your-subdomain>.workers.dev/api/v1
```

## Run Tests
```bash
cd backend-worker
npm test
```

