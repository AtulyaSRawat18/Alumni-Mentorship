# Backend Business Logic Guide

This guide is the working reference for developers extending the Alumni Mentorship Platform. It describes the rules enforced by the current backend and identifies dependencies that future modules must respect.

## Architectural Boundary

Every implemented domain follows this call direction:

```text
Route -> Controller -> Service -> Model/Repository -> PostgreSQL
```

- Routes declare endpoints and attach authentication or role middleware.
- Controllers translate HTTP parameters, body, session, and query data into service calls, then preserve the API response contract.
- Services validate data and enforce roles, ownership, and workflow transitions.
- Models contain SQL, transactions, safe query construction, and database-row mapping.
- PostgreSQL enforces foreign keys, uniqueness, role integrity, check constraints, and timestamps.

Controllers must not import models. Services must not send HTTP responses. Models must not decide whether the caller is allowed to perform an operation.

## Authentication Flow

### Signup

1. Normalize email by trimming and lowercasing it.
2. Require `full_name`, `email`, `password`, and `role`.
3. Validate email format and a minimum password length of eight.
4. Permit public creation of Student and Mentor accounts only. Admin accounts require a trusted operational path.
5. Check for an existing email, hash the password with bcrypt using 12 salt rounds, and insert the account.
6. Map both the preliminary duplicate check and a concurrent database unique violation to HTTP `409`.

Password hashes remain repository data and are never included in successful API responses.

### Login and session

1. Validate and normalize credentials in the Auth Service.
2. Fetch the account by email and compare the bcrypt hash.
3. Return the same `401` message for an unknown account and a wrong password.
4. Regenerate the Express session in the controller to prevent fixation.
5. Store only `userId`, `role`, and `full_name` in the session.

`requireLogin` returns `401` when identity is absent. `requireRole` returns `403` when an authenticated role is not allowlisted. Logout destroys the server session and clears `connect.sid`.

## Role Permissions

| Capability | Student | Mentor | Admin |
| --- | --- | --- | --- |
| Public mentor discovery | Yes | Yes | Yes |
| Create own mentor profile | No | Yes | Managed target only |
| Update/delete mentor profile | No | Own | Managed target only |
| Create booking | Yes | No | No |
| View Student booking dashboard | Own | No | No |
| View Mentor booking dashboard | No | Assigned | No |
| View booking details | Own | Assigned | Any |
| Accept/reject booking | No | Assigned pending only | No |
| Cancel booking | Own pending only | No | No |

Admin profile operations must provide a positive `user_id`. The database trigger rejects creating a mentor profile for an account whose role is not Mentor.

## Mentor Profile Workflow

### Ownership

- Mentor mutations derive the target user ID exclusively from the session.
- Mentor-supplied `user_id` values are ignored.
- Admin mutations require `user_id` in the body or query.
- A unique database constraint permits one profile per user.

### Validation

- `years_of_experience` is required and non-negative.
- `graduation_year`, when supplied, is between 1900 and ten years beyond the current year.
- `preferred_session_duration` is `30`, `45`, or `60`.
- `session_mode` is `Online`, `Offline`, or `Hybrid`.
- `max_active_mentees` is null or non-negative.
- Profile, LinkedIn, GitHub, and portfolio URLs use HTTP or HTTPS.
- Skills are an array, blank entries are removed, and duplicates are collapsed.
- Availability is an array of valid weekdays and `HH:MM` times where start is earlier than end.

Profile writes replace skills and availability in the same transaction as the profile record. A failure rolls the entire operation back.

### Discovery

Search covers mentor name, headline, summary, company, role, industry, topics, and skills. Filters support industry, company, location, experience range, skills, topics, session mode, accepting-bookings state, and graduation year. Sort fields and direction are allowlisted; pagination requires positive integers and caps page size at 100.

Discovery responses expose:

- `id`: mentor profile ID, used by `GET /mentors/:id`.
- `user_id`: Mentor account ID, passed as `mentorId` when creating a booking.

## Booking Creation

1. Require an authenticated Student.
2. Derive `student_id` from the session; never trust a client-provided Student ID.
3. Validate a positive Mentor account ID and prevent self-booking.
4. Verify that the target is a Mentor, has a profile, and is accepting bookings.
5. Validate required topic, message, date, time, duration, and mode.
6. Reject invalid calendar dates and past dates using the server's local date boundary.
7. Reject duplicate pending requests matching Student, Mentor, case-insensitive topic, and preferred date.
8. Insert with status `Pending`.

The partial unique index is the concurrency-safe duplicate guard. The Service converts its unique violation to HTTP `409`.

## Booking Lifecycle

```text
                +----------+
                | Pending  |
                +----+-----+
                     |
          +----------+----------+
          |          |          |
          v          v          v
      Accepted    Rejected   Cancelled
          |
          v
      Completed
```

### Implemented transitions

| Current | Requested | Actor | Result |
| --- | --- | --- | --- |
| Pending | Accepted | Owning Mentor | Allowed |
| Pending | Rejected | Owning Mentor | Allowed |
| Pending | Cancelled | Owning Student | Allowed |
| Accepted | Completed | Owning Mentor | Allowed |
| Any non-Pending | Accepted/Rejected/Cancelled | Any | `409 Conflict` |

Pending updates include the current status and owner in the SQL `WHERE` clause. If another request wins the race, the update affects no row and the Service returns `409`.

### Completion

The owning Mentor completes a booking by sending `{"status":"Completed"}` to the existing status endpoint. Only `Accepted` may become `Completed`; the repository conditions the update on `status = 'Accepted'` so concurrent transitions remain safe. Completed is terminal.

## Booking Ownership and Visibility

- Student dashboard: session Student's records, newest creation first, grouped by status.
- Mentor dashboard: session Mentor's assigned records, nearest preferred date/time first, grouped by status.
- Booking detail: Student owner, assigned Mentor, or Admin.
- Mentor status update: assigned Mentor only.
- Cancellation: Student owner only.
- No booking deletion operation exists; lifecycle changes are status updates.

Booking detail queries join users and mentor profiles so consumers receive Student identity, Mentor identity, profile summary, request data, status, and creation timestamp without issuing repeated queries.

## Validation and Error Semantics

- `400 Bad Request`: malformed IDs, bodies, query values, dates, modes, durations, URLs, or unsupported requested statuses.
- `401 Unauthorized`: no authenticated session or invalid credentials.
- `403 Forbidden`: authenticated caller has the wrong role or does not own the resource.
- `404 Not Found`: requested account, profile, Mentor, or booking does not exist.
- `409 Conflict`: duplicate resource, duplicate pending booking, or invalid/racing state transition.
- `500 Internal Server Error`: unexpected infrastructure or programming failure.

All SQL values are parameterized. The only interpolated SQL fragments are repository-owned columns, directions, and filter clauses selected from fixed allowlists.

## Dashboard Data Dependencies

The implemented Dashboard module composes Auth, Booking, Mentor, and Forum services. `GET /dashboard/student` and `GET /dashboard/mentor` expose role-specific render-ready data without accepting a user ID. The lower-level booking dashboard endpoints remain available and return `Pending`, `Accepted`, `Completed`, `Rejected`, and `Cancelled` groups.

Mentor discovery supplies profile and user identifiers needed to navigate profile details and create bookings. Booking detail already includes joined participant and Mentor profile data.

The Dashboard Service does not query models directly or reproduce grouping and permission rules. Forum services expose reusable methods for personal posts/comments, recent comments, unanswered posts, and category counts. Notifications, feedback, and ratings still require future tables and services. Detailed aggregation design is documented in `docs/DASHBOARD.md`.

## Discussion Forum Rules

- Only authenticated Students and Mentors may read or contribute forum content.
- Post titles, bodies, and categories are required; comment bodies are required. Whitespace-only values are rejected.
- Titles are limited to 200 characters to match the database column.
- Categories are restricted to the shared allowlist enforced by both the Service and PostgreSQL.
- Post and comment responses include joined author ID, name, email, and role.
- Only the author may edit or delete a post or comment. Services verify ownership, and mutation SQL includes `author_id` as a second guard.
- Deleting a post cascades to its comments. Individual comments can also be deleted without affecting the post.
- Search supports exact category, numeric author ID or author name/email, and indexed full-text keywords across title and body.
- Sort values are allowlisted as newest, oldest, or most commented. Pagination defaults to 20 and caps page size at 100.
- Forum repositories include indexes and reusable queries for My Posts, My Comments, recent discussions/comments, unanswered posts, and post counts by category.

## Operational Readiness Notes

- Express's default in-memory session store is suitable only for local development. Production requires a persistent shared store.
- Production enables secure cookies through `NODE_ENV=production`; deploy behind HTTPS and a trusted proxy.
- Configure a fixed trusted CORS origin, rate limiting, CSRF protection, structured logging, and managed secrets before public deployment.
- Automated unit and integration coverage is not yet present. Prioritize authorization matrices, state-transition races, validation boundaries, and repository integration tests.
## Meeting Coordination Rules

- Only the assigned mentor may confirm or edit a session.
- Confirmation requires a `Pending` booking and changes it to `Accepted` in the same transaction as
  the meeting-detail update.
- Google Meet, Zoom, Microsoft Teams, and Other require an HTTP(S) meeting URL.
- In Person requires a location. Phone Call does not require a link.
- Mentor contact accepts email, phone, LinkedIn, or website formats.
- Mentor messages are limited to 500 characters and HTML markup is rejected.
- Private notes are mentor/admin-only response data.
- Meeting information is editable only while a booking is `Accepted`.
- Completion requires the current server time to be at or after the calculated session end.
- Row locks serialize concurrent confirmation, edit, and completion attempts.
