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

## Local Setup

1. Install Node.js and PostgreSQL 15 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set PostgreSQL credentials and a strong `SESSION_SECRET`.
4. Create an `alumni_platform` database.
5. Run `database/schema.sql`, followed optionally by `database/seed.sql`.
6. Start the backend with `npm start`.
7. In a second terminal, start the React frontend with `npm run dev`.
8. Open `http://localhost:5173`.

For an existing database, apply migrations in milestone order instead of recreating the schema.

## Environment Variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | HTTP port | `3000` |
| `NODE_ENV` | Runtime environment | `development` |
| `SESSION_SECRET` | Session signing secret; required in production | Development fallback |
| `CLIENT_ORIGIN` | Credentialed CORS origin; required in production | Dynamic in development |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_NAME` | Database name | `alumni_platform` |
| `DB_USER` | Database user | `postgres` |
| `DB_PASSWORD` | Database password | Required at startup |
| `DB_POOL_MAX` | Maximum pooled connections | `10` |
| `DB_IDLE_TIMEOUT_MS` | Idle connection timeout | `30000` |
| `VITE_API_URL` | Frontend API base URL | `/api` through the Vite proxy |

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

Vite proxies `/api` to `http://localhost:3000` in development. Axios sends credentials on every request, and the Auth Context restores the server session through `/auth/me` after refresh.

The interface implements Student and Mentor dashboards, mentor discovery/profile/booking, complete booking management, discussion posts/comments, account editing, Mentor profile onboarding, protected routes, responsive navigation, validation, loading/error/empty states, confirmation modals, and toast feedback.

## Production Notes

- HTTPS deployments set `NODE_ENV=production`, enabling secure session cookies and proxy trust.
- Replace Express's default in-memory session store with a shared persistent store before horizontal scaling or production deployment.
- Configure an explicit trusted CORS origin for deployment.
- Add rate limiting, CSRF protection, structured logging, and secret management at the deployment boundary.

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
- Persistent production session storage
- Deployment and observability
