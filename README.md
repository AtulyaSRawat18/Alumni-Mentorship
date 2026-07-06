# Alumni Mentorship Platform

The Alumni Mentorship Platform connects students with alumni mentors for structured mentorship sessions. It provides session-based authentication, searchable mentor profiles, and a role-aware booking workflow backed by PostgreSQL.

The backend is organized so future notifications, feedback, ratings, and deployment work can reuse the same routing, authorization, service, and repository boundaries.

## Technology

- Frontend: React 18, Vite, React Router, Axios, Context API, and modular global CSS
- API: Node.js and Express
- Authentication: server-side sessions and bcrypt password hashes
- Database: PostgreSQL
- Interface: JSON REST API

## Architecture

```text
Frontend
   |
   v
Express Routes
   |
   v
Controllers (HTTP translation only)
   |
   v
Services (validation, authorization, workflows)
   |
   v
Models / Repositories (parameterized SQL and row mapping)
   |
   v
PostgreSQL
```

Routes select middleware and controller handlers. Controllers read HTTP input and construct the existing JSON response envelopes. Services enforce role, ownership, validation, and state rules. Models own SQL, transactions, and result mapping. PostgreSQL constraints provide the final integrity boundary.

## Implemented Modules

### Authentication

- Student and Mentor registration
- bcrypt password hashing with 12 salt rounds
- Login with session-ID regeneration to prevent session fixation
- Logout and cookie clearing
- Current-user lookup
- Role middleware for protected endpoints
- Administrative accounts must be provisioned through a trusted database or operational process; public signup cannot create Admin users

### Mentor Profiles

- Public mentor discovery and profile details
- Search, filtering, sorting, and pagination
- Skills and recurring availability slots
- Mentor-owned profile creation, replacement, and deletion
- Admin-managed profiles when an explicit `user_id` is supplied
- Booking preference and accepting-bookings settings

### Booking System

- Student booking creation with a default `Pending` status
- Duplicate-pending-request prevention
- Student and Mentor booking dashboards grouped by status
- Mentor accept/reject operations
- Student cancellation of pending requests
- Joined booking details with student, mentor, and mentor-profile data
- Concurrency-safe pending-state updates

The lifecycle is complete through `Accepted -> Completed`; terminal bookings cannot be modified.

### Meeting Coordination

Accepting a request is a transactional session-confirmation operation. The mentor must provide a
meeting mode and the mode-specific connection details before the booking becomes `Accepted`.

```text
Pending -> Confirm with meeting details -> Accepted -> Scheduled end reached -> Completed
```

- Supported modes: Google Meet, Zoom, Microsoft Teams, Phone Call, In Person, and Other.
- Online modes require a valid HTTP(S) meeting link; in-person sessions require a venue.
- Mentors may edit meeting details only on their own accepted bookings.
- Private mentor notes are never included in student responses.
- Meeting changes refresh `meeting_last_updated` through a database trigger.
- Completion is rejected until the backend-calculated end time (date + start time + duration).
- Completed bookings are immutable but retain their meeting history.

Meeting coordination follows the existing route -> controller -> service -> model architecture.
Validation, authorization, state transitions, and transaction orchestration remain in the service;
models contain only database operations.

### Discussion Forum

- Student- and Mentor-only forum access
- Post and comment creation, reading, editing, and deletion
- Service-enforced author ownership
- Category validation and joined author details
- Category, author, and full-text keyword filtering
- Newest, oldest, and most-commented sorting
- Dashboard-ready queries for personal activity, recent comments, unanswered posts, and category counts

### Dashboard

- Role-specific Student and Mentor dashboard endpoints
- Render-ready profile, booking, forum, recommendation, and statistics data
- Parallel service composition with SQL-backed aggregate totals

## Booking Workflow

```text
Student
  |
  v
Create Booking
  |
  v
Pending
  |--------------------------|
  |              |           |
  v              v           v
Accepted       Rejected    Cancelled
  |
  v
Completed
```

Implemented API transitions are `Pending -> Accepted`, `Pending -> Rejected`, `Pending -> Cancelled`, and `Accepted -> Completed`.

## Business Rules

### Authentication

- Email addresses are normalized to lowercase and must have a valid format.
- Passwords must contain at least eight characters and are never returned by the API.
- Public registration permits only Student and Mentor roles.
- Login failures use the same response for unknown email and incorrect password.
- Successful login regenerates the session before identity and role are stored.
- Protected routes require a session containing `userId`; role-restricted routes additionally check `role`.

### Mentor profiles

- A mentor account can own at most one profile.
- Mentors manage only the profile linked to their session user ID.
- Admin profile mutations require an explicit valid `user_id`.
- Experience and capacity values cannot be negative.
- Session duration is `30`, `45`, or `60`; mode is `Online`, `Offline`, or `Hybrid`.
- Availability uses valid weekday names, 24-hour times, and a start earlier than the end.
- External links must use HTTP or HTTPS.
- Discovery sort fields, order, filters, page, and page size are allowlisted and validated.

### Bookings

- Only authenticated Students create bookings; `studentId` always comes from the session.
- Students cannot book themselves.
- The target must be a Mentor with a profile that accepts bookings.
- Topic, message, date, time, duration, and mode are required and validated.
- Preferred dates cannot be invalid calendar dates or dates in the past.
- Duration is `30`, `45`, or `60`; mode is `Online`, `Offline`, or `Hybrid`.
- A Student cannot create duplicate pending bookings for the same Mentor, case-insensitive topic, and date.
- Mentors view and manage only bookings assigned to them.
- Students view and cancel only their own bookings.
- Only `Pending` bookings may be accepted, rejected, or cancelled.
- Rejected, Cancelled, and Completed bookings are terminal.
- Only Accepted bookings may become Completed.
- Bookings are never deleted.

More detail is maintained in [docs/BUSINESS_LOGIC.md](docs/BUSINESS_LOGIC.md).

## API Summary

All routes are relative to `http://localhost:3000` by default.

### Platform

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/` | Public | API status |
| GET | `/health` | Public | Process health check |

### Authentication

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/signup` | Public | Register a Student or Mentor |
| POST | `/auth/login` | Public | Authenticate and establish a session |
| POST | `/auth/logout` | Public | Destroy the current session |
| GET | `/auth/me` | Authenticated | Return the current user |

### Mentor profiles

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/mentors` | Public | Search and filter mentor profiles |
| GET | `/mentors/:id` | Public | Fetch a profile by profile ID |
| POST | `/mentors/profile` | Mentor/Admin | Create a profile |
| PUT | `/mentors/profile` | Mentor/Admin | Replace a profile |
| DELETE | `/mentors/profile` | Mentor/Admin | Delete a profile |

Admin mutations pass `user_id` in the request body or query. Mentor discovery returns both profile `id` and account `user_id`; booking creation uses `user_id` as `mentorId`.

### Bookings

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/bookings` | Student | Create a pending request |
| GET | `/bookings/my` | Student | Legacy flat list of the Student's bookings |
| GET | `/bookings/student` | Student | Student dashboard grouped by status |
| GET | `/bookings/mentor` | Mentor | Mentor dashboard grouped by status |
| GET | `/bookings/:id` | Owner/Admin | Joined booking details |
| PATCH | `/bookings/:id/status` | Owning Mentor | Accept or reject a pending booking |
| PATCH | `/bookings/:id/cancel` | Owning Student | Cancel a pending booking |

### Discussion Forum

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/forum/posts` | Student/Mentor | Search, filter, sort, and paginate posts |
| GET | `/forum/posts/:id` | Student/Mentor | Return one post with author details |
| POST | `/forum/posts` | Student/Mentor | Create a post |
| PATCH | `/forum/posts/:id` | Author | Edit a post |
| DELETE | `/forum/posts/:id` | Author | Delete a post and its comments |
| GET | `/forum/posts/:id/comments` | Student/Mentor | List comments for a post |
| POST | `/forum/posts/:id/comments` | Student/Mentor | Add a comment |
| PATCH | `/comments/:id` | Author | Edit a comment |
| DELETE | `/comments/:id` | Author | Delete a comment |

### Dashboard

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/dashboard/student` | Student | Return the current Student's dashboard |
| GET | `/dashboard/mentor` | Mentor | Return the current Mentor's dashboard |

See [docs/DASHBOARD.md](docs/DASHBOARD.md) for the aggregation and query design.

## Folder Structure

```text
backend/
  config/         PostgreSQL connection configuration
  controllers/    HTTP input/output adapters
  middleware/     Authentication, role, error, and request middleware
  models/         PostgreSQL repositories and transaction code
  routes/         Express endpoint declarations
  services/       Business logic and application workflows
  utils/          Shared framework-independent helpers
database/         Canonical schema, migrations, and seed data
docs/             Developer guides and Postman collections
frontend/         Browser client workspace
tests/            Automated test workspace
```

## Database Overview

- `users` stores account identity, normalized email, password hash, and role.
- `mentor_profiles` has a one-to-one relationship with Mentor users and stores professional and mentoring preferences.
- `mentor_skills` contains the one-to-many skills associated with a mentor profile.
- `mentor_availability` contains recurring weekly time windows for a mentor profile.
- `bookings` links one Student user to one Mentor user and stores request details and lifecycle status.
- `forum_posts` stores categorized discussion topics authored by Student or Mentor users.
- `forum_comments` links replies to both a forum post and an author; comments cascade when their post is deleted.

Foreign keys enforce ownership relationships. Role-check triggers prevent non-Students and non-Mentors from occupying booking participant columns. A partial unique index prevents duplicate pending requests, and update triggers maintain timestamps.

## Production Architecture

```text
Browser
  |
  | HTTPS
  v
Vercel (React + Vite static application)
  |
  | Credentialed REST requests using VITE_API_URL
  v
Render (Node.js + Express API)
  |
  | TLS PostgreSQL connection using DATABASE_URL
  v
Neon PostgreSQL (application data + persistent sessions)
```

Local and hosted environments use the same code. Only environment values change.

## Running Locally

1. Install Node.js 20+, PostgreSQL 15+, and project dependencies with `npm install`.
2. Copy `.env.example` to `.env`.
3. Copy `frontend/.env.example` to `frontend/.env`.
4. Set local PostgreSQL credentials in `.env`; leave `DATABASE_URL` empty.
5. Create the database named by `DB_NAME`.
6. Apply `database/schema.sql`. Optionally apply `database/seed.sql` or run `npm run seed:demo`.
7. Start the backend with `npm start`.
8. Start Vite in a second terminal with `npm run dev`.
9. Open the Vite address shown in the terminal.

For an existing database, apply the idempotent migrations rather than rerunning the destructive
canonical schema.

## Environment Configuration

The backend fails fast when required configuration is missing. No secret or deployed URL has a
source-code fallback.

### Backend variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | Yes | `development` locally; `production` on Render |
| `PORT` | Yes | API listener; Render injects this automatically |
| `DATABASE_URL` | Hosted | Neon connection string; takes precedence over individual `DB_*` values |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Local | Individual PostgreSQL connection values used when `DATABASE_URL` is empty |
| `DB_SSL` | No | Enables certificate-verified TLS for individual `DB_*` connections |
| `DB_POOL_MAX` | No | Application connection-pool limit |
| `DB_IDLE_TIMEOUT_MS` | No | Idle connection timeout |
| `DB_CONNECTION_TIMEOUT_MS` | No | Connection attempt timeout |
| `SESSION_SECRET` | Yes | Random session-signing secret; minimum 32 characters in production |
| `CLIENT_URL` | Yes | Allowed frontend origin; comma-separated exact origins are supported |
| `SESSION_COOKIE_NAME` | Yes | Session cookie name |
| `SESSION_COOKIE_SECURE` | Yes | `false` locally and `true` in production |
| `SESSION_COOKIE_SAME_SITE` | Yes | `lax` locally and `none` for separate Vercel/Render origins |
| `SESSION_COOKIE_MAX_AGE_MS` | Yes | Session lifetime in milliseconds |
| `SESSION_COOKIE_DOMAIN` | No | Leave empty unless using a compatible custom parent domain |
| `TRUST_PROXY` | Yes | `false` locally and `1` behind Render's proxy |

### Frontend variable

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Yes | Absolute Render API origin in production; local API origin during development |

Never expose `DATABASE_URL`, `DB_PASSWORD`, or `SESSION_SECRET` as `VITE_*` variables. Vite embeds
all `VITE_*` values into browser assets.

## Database Setup

### Local PostgreSQL

Use the individual `DB_*` variables. `DATABASE_URL` must be empty. Apply `database/schema.sql` to a
new database, then optionally load seed data.

### Neon PostgreSQL

1. Create a Neon project and database.
2. In Neon **Connect**, copy the connection string. A pooled runtime connection is recommended;
   keep `sslmode=require` and any channel-binding parameter Neon provides.
3. Use Neon SQL Editor with the direct connection to apply `database/schema.sql` for a fresh
   deployment. Use the migration files for an existing schema.
4. Save the pooled connection string as Render's `DATABASE_URL` secret.
5. Do not commit the connection string or place it in Vercel.

The backend automatically prefers `DATABASE_URL`. PostgreSQL-backed sessions are stored in
`user_sessions`, which is created on first startup when absent.

## Render Backend Deployment

The included `render.yaml` defines the Node web service.

1. Push the deployment branch to GitHub and create a Render Blueprint from the repository.
2. Provide the prompted `DATABASE_URL` and `CLIENT_URL` values.
3. Set `CLIENT_URL` to the final Vercel frontend origin without a trailing slash.
4. Render generates `SESSION_SECRET`; never copy it into frontend settings.
5. Deploy and verify `/health` returns a successful response.

Render commands:

```text
Build: npm ci --omit=dev
Start: npm start
Health check: /health
```

## Vercel Frontend Deployment

The included `vercel.json` selects Vite, publishes `dist`, adds SPA route rewrites, and applies basic
security headers.

1. Import the same GitHub repository into Vercel.
2. Keep the repository root as the project root.
3. Add `VITE_API_URL` with the deployed Render API origin, without a trailing slash.
4. Deploy using `npm run build`; Vercel serves the generated `dist` directory.
5. Copy the resulting frontend origin into Render's `CLIENT_URL`, then redeploy the backend.

Because Vercel and Render use different sites, production sessions use `Secure` and
`SameSite=None`. Axios sends credentials on every request.

### CORS and Vercel previews

The API uses a reusable dynamic origin validator. Credentialed CORS cannot use a wildcard origin,
so configured production origins are matched exactly. In development, the local Vite origin is
allowed. In production, HTTPS subdomains of `vercel.app` are accepted for generated preview
deployments; HTTP, lookalike domains, custom ports, and unrelated origins are rejected. Missing
origins remain valid for health checks and server-to-server requests.

## Build Commands

```bash
npm ci             # reproducible dependency install
npm test           # backend service tests
npm run build      # production frontend build to dist/
npm start          # Express API
npm run dev        # Vite development server
npm run dev:backend # Express with nodemon
```

## Common Deployment Issues

- **CORS rejection:** `CLIENT_URL` must exactly match the production browser origin, including
  scheme and excluding paths. Remove a trailing slash or list multiple exact custom origins
  separated by commas. HTTPS Vercel preview subdomains are accepted automatically.
- **Login succeeds but the session disappears:** production requires HTTPS,
  `SESSION_COOKIE_SECURE=true`, `SESSION_COOKIE_SAME_SITE=none`, and `TRUST_PROXY=1`.
- **Database connection fails:** use the complete Neon connection string and retain its TLS query
  parameters. Confirm the database schema has been applied.
- **Direct-link 404 on Vercel:** keep `vercel.json` at repository root so SPA routes rewrite to
  `index.html`.
- **Frontend still calls an old backend:** Vite variables are build-time values. Update
  `VITE_API_URL` and redeploy Vercel.
- **Render health check fails:** confirm the service receives `PORT`, can reach Neon, and starts with
  `npm start`.

## Production Checklist

- Set every required Render and Vercel environment value.
- Use a strong generated session secret and Neon TLS connection string.
- Apply the database schema before serving traffic.
- Confirm `/health`, login, logout, and a credentialed protected request.
- Confirm Render `CLIENT_URL` and Vercel `VITE_API_URL` point to each other correctly.
- Keep `.env` files, database dumps, and platform credentials outside Git.

## React Frontend

The frontend lives in `frontend/` and consumes the real REST API—there is no mock-data layer.

```text
frontend/
  src/
    components/     Reusable UI, content cards, modals, forms and route guards
    contexts/       Authentication and toast state
    hooks/          Shared asynchronous data hooks
    layouts/        Public authentication and protected application shells
    pages/          Dashboard, mentors, bookings, forum, profile and error pages
    services/       Central Axios client and domain API methods
    styles/         Design tokens and responsive component styling
    utils/          Formatting helpers
```

Frontend commands:

```bash
npm run dev       # Vite development server on port 5173
npm run build     # Production build to dist/
npm run preview   # Preview the production build
npm run dev:backend # Backend with nodemon
```

The central Axios client reads only `VITE_API_URL`, sends credentials on every request, and restores
the server session through `/auth/me` after refresh.

The interface implements Student and Mentor dashboards, mentor discovery/profile/booking, complete booking management, discussion posts/comments, account editing, Mentor profile onboarding, protected routes, responsive navigation, validation, loading/error/empty states, confirmation modals, and toast feedback.

## Documentation

- [API reference](docs/API.md)
- [Business rules](docs/BUSINESS_LOGIC.md)
- [Database design](docs/DATABASE.md)
- [Dashboard architecture](docs/DASHBOARD.md)
- [Testing guide](docs/TESTING.md)

## Future Modules

- Student and Mentor Dashboard UI
- Notifications
- Feedback and Ratings
- Automated unit, integration, and authorization tests
- Notifications and deployment observability
