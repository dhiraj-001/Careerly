# Career Tracker API Documentation

Base URL: `http://localhost:5000/api/v1` (Health check at `GET /health`)

## 1. Response Format

All endpoints return a consistent JSON envelope.

### Success Response
```json
{
  "success": true,
  "message": "Opportunity created successfully",
  "data": { "_id": "..." },
  "meta": null
}
```

### Paginated Response
```json
{
  "success": true,
  "message": "Opportunities fetched successfully",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "totalPages": 3
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "deadline",
      "message": "Must be a valid ISO 8601 date or YYYY-MM-DD date"
    }
  ]
}
```

Common HTTP status codes: `200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`.

---

## 2. Authentication

All private endpoints require:
```http
Authorization: Bearer <accessToken>
```

- Access tokens are short-lived (`JWT_ACCESS_EXPIRES_IN`, default `15m`).
- Refresh tokens (`JWT_REFRESH_EXPIRES_IN`, default `7d`) are stored as SHA-256 hashes in the user document, rotated on every `/auth/refresh` call, and all sessions are revoked if refresh-token reuse is detected.
- Email delivery for password reset is **not** configured in this version; use `PATCH /api/v1/auth/change-password` while authenticated.

---

## 3. Date, Timezone & Deadline Semantics

- All timestamps are stored in MongoDB as **UTC**.
- Each user has an IANA `timezone` in their profile (default `Asia/Kolkata`).
- **Date-only deadlines (`YYYY-MM-DD`)**: When a client sends a date-only string (e.g. `"2027-03-15"`), the backend anchors it to `23:59:59.999` in the user's configured timezone (`deadlineIsDateOnly: true`) and also returns `deadlineLocalDate: "2027-03-15"`. This prevents timezone shifts from moving the calendar day backward and ensures an item due "today" is not marked overdue before the user's local midnight.
- **Exact timestamps (ISO 8601 with time/offset)**: Stored as the exact UTC instant (`deadlineIsDateOnly: false`).

---

## 4. Data Model Relationships & Enums

- `User` 1 ── * `Opportunity` (`owner`)
- `Opportunity` 1 ── * `Application` (`opportunity`; at most 1 `isActive: true` unless user explicitly calls `/reapply`)
- `Application` 1 ── * `Interview` (`application`)
- `User` 1 ── * `Reminder` (`owner`, optional `opportunity`, optional `application`)
- `User` 1 ── * `CompanyWatch` (`owner`, optional `convertedOpportunity`)
- `User` 1 ── * `Note` (`owner`, `relatedEntityType`: `OPPORTUNITY` | `APPLICATION` | `GENERAL`)

### Enums
- **Opportunity Type**: `JOB`, `INTERNSHIP`, `APPRENTICESHIP`, `FELLOWSHIP`, `OTHER`
- **Work Mode**: `REMOTE`, `HYBRID`, `ONSITE`, `NOT_SPECIFIED`
- **Employment Type**: `FULL_TIME`, `PART_TIME`, `CONTRACT`, `TEMPORARY`, `NOT_SPECIFIED`
- **Priority**: `LOW`, `MEDIUM`, `HIGH`
- **Opportunity Status**: `SAVED`, `PLANNED`, `READY_TO_APPLY`, `APPLIED`, `CLOSED`, `NOT_INTERESTED`, `ARCHIVED`
- **Application Status**: `APPLIED`, `ASSESSMENT`, `INTERVIEW`, `OFFER`, `REJECTED`, `WITHDRAWN`, `NO_RESPONSE`
- **Reminder Type**: `CHECK_ADVERTISEMENT`, `APPLICATION_DEADLINE`, `PREPARE_APPLICATION`, `FOLLOW_UP`, `INTERVIEW`, `CUSTOM`
- **Reminder Status**: `PENDING`, `COMPLETED`, `DISMISSED`
- **Watch Status**: `ACTIVE`, `CHECKED`, `CANCELLED`
- **Interview Type**: `PHONE`, `VIDEO`, `IN_PERSON`, `ASSESSMENT`, `OTHER`
- **Interview Status**: `SCHEDULED`, `COMPLETED`, `CANCELLED`, `RESCHEDULED`
- **Note Entity Type**: `OPPORTUNITY`, `APPLICATION`, `GENERAL`

---

## 5. Endpoints Reference

### Health
- `GET /health` (Public) — Returns API status, environment, and database connection state.

### Auth (`/api/v1/auth`)
- `POST /auth/register` (Public) — Body: `{ name, email, password, timezone? }`. Returns `{ user, tokens }`.
- `POST /auth/login` (Public) — Body: `{ email, password }`. Returns `{ user, tokens }`.
- `POST /auth/refresh` (Public) — Body: `{ refreshToken }`. Rotates refresh token and returns `{ tokens }`.
- `POST /auth/logout` (Auth) — Body: `{ refreshToken?, all? }`. Revokes specified or all refresh tokens.
- `GET /auth/me` (Auth) — Returns authenticated user profile.
- `PATCH /auth/me` (Auth) — Updates `name`, `phone`, `currentLocation`, `education`, `skills`, `preferences`, `timezone`.
- `PATCH /auth/change-password` (Auth) — Body: `{ currentPassword, newPassword }`. Revokes active refresh sessions.

### Opportunities (`/api/v1/opportunities`) — All Auth Required
- `POST /opportunities` — Create saved opportunity (defaults to `status: "SAVED"`, does not create an application).
- `GET /opportunities` — Query: `search`, `status`, `opportunityType`, `workMode`, `location`, `priority`, `isBookmarked`, `isArchived`, `companyName`, `sourceName`, `deadlineFrom`, `deadlineTo`, `sortBy` (`deadline|createdAt|updatedAt|priority|companyName`), `sortOrder` (`asc|desc`), `page`, `limit` (max 100).
- `GET /opportunities/upcoming-deadlines` — Query: `days` (default 14), `page`, `limit`.
- `GET /opportunities/overdue-deadlines` — Query: `page`, `limit`.
- `GET /opportunities/:id`
- `PATCH /opportunities/:id`
- `DELETE /opportunities/:id`
- `PATCH /opportunities/:id/status` — Body: `{ status }`.
- `PATCH /opportunities/:id/bookmark` — Body: `{ isBookmarked? }` (toggles if omitted).

### Applications (`/api/v1/applications`) — All Auth Required
- `POST /applications` — Body: `{ opportunity, appliedAt?, status?, applicationMethod?, applicationReference?, resumeVersion?, coverLetterUsed?, contactPerson?, currentStage?, followUpAt?, outcomeNotes?, note? }`. Marks linked opportunity as `APPLIED`.
- `GET /applications` — Query: `search`, `status`, `companyName`, `opportunityType`, `appliedFrom`, `appliedTo`, `followUpFrom`, `followUpTo`, `isActive`, `sortBy` (`appliedAt|lastUpdatedAt|createdAt|followUpAt|status`), `sortOrder`, `page`, `limit`.
- `GET /applications/statistics` — Returns totals, counts by status, and conversion percentages.
- `GET /applications/:id`
- `PATCH /applications/:id`
- `DELETE /applications/:id` — Deletes application only; preserves linked opportunity.
- `PATCH /applications/:id/status` — Body: `{ status, currentStage?, note?, outcomeNotes? }`. Appends to `statusHistory`.
- `POST /applications/:id/reapply` — Deactivates prior active attempt and creates a new attempt with `attemptNumber + 1`.

### Reminders (`/api/v1/reminders`) — All Auth Required
- `POST /reminders` — Body: `{ title, remindAt, description?, type?, priority?, opportunity?, application? }`.
- `GET /reminders` — Query: `status`, `type`, `priority`, `opportunity`, `application`, `remindFrom`, `remindTo`, `sortBy` (`remindAt|priority|createdAt|updatedAt`), `sortOrder`, `page`, `limit`.
- `GET /reminders/upcoming` — Query: `days` (default 14), `page`, `limit`.
- `GET /reminders/overdue` — Query: `page`, `limit`. Returns `PENDING` reminders where `remindAt < now`.
- `GET /reminders/:id`
- `PATCH /reminders/:id`
- `DELETE /reminders/:id`
- `PATCH /reminders/:id/complete`
- `PATCH /reminders/:id/dismiss`

### Company Watchlist (`/api/v1/watches`) — All Auth Required
- `POST /watches` — Body: `{ companyName, careersPageUrl?, expectedAdDate?, expectedAdRangeStart?, expectedAdRangeEnd?, roleOrDepartment?, source?, notes?, reminderDate?, status? }`.
- `GET /watches` — Query: `status`, `companyName`, `search`, `reminderFrom`, `reminderTo`, `sortBy` (`reminderDate|expectedAdDate|companyName|createdAt`), `sortOrder`, `page`, `limit`.
- `GET /watches/:id`
- `PATCH /watches/:id`
- `DELETE /watches/:id`
- `PATCH /watches/:id/check` — Body: `{ notes?, convertedOpportunity? }`. Marks `status: "CHECKED"` and sets `checkedAt`.

### Interviews (`/api/v1/interviews`) — All Auth Required
- `POST /interviews` — Body: `{ application, roundName, scheduledAt, interviewType?, timezone?, meetingUrl?, location?, contactPerson?, status?, preparationNotes?, feedbackNotes? }`.
- `GET /interviews` — Query: `application`, `status`, `interviewType`, `scheduledFrom`, `scheduledTo`, `sortBy`, `sortOrder`, `page`, `limit`.
- `GET /interviews/upcoming` — Query: `days` (default 30), `page`, `limit`.
- `GET /interviews/:id`
- `PATCH /interviews/:id`
- `DELETE /interviews/:id`

### Notes (`/api/v1/notes`) — All Auth Required
- `POST /notes` — Body: `{ title, content, relatedEntityType?, opportunity?, application? }`.
- `GET /notes` — Query: `relatedEntityType`, `opportunity`, `application`, `search`, `sortBy`, `sortOrder`, `page`, `limit`.
- `GET /notes/:id`
- `PATCH /notes/:id`
- `DELETE /notes/:id`

### Dashboard (`/api/v1/dashboard`) — All Auth Required
- `GET /dashboard/summary` — Returns aggregated counts, grouped breakdowns, recent opportunities/applications, upcoming interviews, and active watch reminders scoped to the current user.

---

## 6. Example `curl` Workflow

```bash
# 1. Register
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Dhiraj","email":"dhiraj@example.com","password":"Password123"}'

# 2. Save an opportunity (does NOT mark as applied)
curl -X POST http://localhost:5000/api/v1/opportunities \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Backend Intern","companyName":"Acme","opportunityType":"INTERNSHIP","deadline":"2027-01-15"}'

# 3. Record a future company advertisement to check later
curl -X POST http://localhost:5000/api/v1/watches \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"companyName":"ABC Company","careersPageUrl":"https://abc.example/careers","expectedAdDate":"2027-12-15","roleOrDepartment":"Summer Internships","notes":"Check ABC Company careers page on 15 December"}'
```

---

## 7. Notes for Future React / React Native Clients

- **Token Storage**:
  - **React Web**: Store `accessToken` in memory (or short-lived state) and `refreshToken` securely; use an Axios/Fetch interceptor to call `POST /api/v1/auth/refresh` on `401` responses.
  - **React Native**: Store `refreshToken` in `expo-secure-store` or `react-native-keychain`, and keep `accessToken` in memory. Note that mobile apps do not send an `Origin` header, which this API's CORS configuration explicitly allows.
- **CORS**: Add your React dev/production origins to `CLIENT_ORIGINS` in `.env`.
- **Pagination**: All list endpoints return `meta: { page, limit, total, totalPages }` for infinite scroll or paginated tables.

