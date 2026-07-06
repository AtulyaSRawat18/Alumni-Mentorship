# REST API Reference

Default base URL: `http://localhost:3000`

Requests and responses use JSON. Authentication is session-cookie based; frontend requests must include credentials. Every response begins with:

```json
{ "success": true, "message": "Human-readable result" }
```

Errors use:

```json
{
  "success": false,
  "message": "Human-readable error",
  "errors": [{ "field": "optional", "message": "optional validation detail" }]
}
```

`errors` is included only when structured validation details exist.

## Platform

### `GET /`

Public API availability message.

### `GET /health`

Public process health response. Database connectivity is verified during server startup.

## Authentication

### `POST /auth/signup`

Public. Creates a Student or Mentor account.

```json
{
  "full_name": "Asha Rao",
  "email": "asha@example.com",
  "password": "StrongPass123!",
  "role": "Student"
}
```

Returns `201`. Public Admin signup is forbidden. Duplicate email returns `409`; invalid fields return `400`.

### `POST /auth/login`

Public. Authenticates and regenerates the session ID.

```json
{ "email": "asha@example.com", "password": "StrongPass123!" }
```

Returns `200` with `data.user` and a session cookie. Invalid credentials return `401`.

### `POST /auth/logout`

Destroys the current session and clears its cookie. Returns `200`, including when no session exists.

### `GET /auth/me`

Authenticated. Returns `data.user` for the current session. Missing session returns `401`.

### `PATCH /auth/me`

Authenticated. Updates the current account's `full_name` and `email`; identity comes from the session. Duplicate email returns `409`.

## Mentor Profiles

### `GET /mentors`

Public discovery endpoint. Query parameters:

| Parameter | Values |
| --- | --- |
| `search` | Name, headline, summary, company, role, industry, topic, or skill text |
| `industry`, `company`, `location` | Partial text |
| `experience` | `0-2`, `3-5`, `5-10`, `10+` |
| `skill`, `topic` | Comma-separated text values |
| `sessionMode` | `Online`, `Offline`, `Hybrid` |
| `accepting` | `true`, `false` |
| `graduationYear` | Valid year |
| `sort` | `name`, `experience`, `company`, `newest`, `oldest` |
| `order` | `asc`, `desc` |
| `page`, `limit` | Positive integers; limit capped at 100 |

Returns `data` and `pagination`. Each result exposes profile `id` and Mentor account `user_id`; use `user_id` as `mentorId` for bookings.

### `GET /mentors/:id`

Public. Returns a Mentor profile by profile ID. Invalid ID returns `400`; missing profile returns `404`.

### `POST /mentors/profile`

Mentor or Admin. Mentors create their own profile; Admins supply `user_id` in body or query.

Important body fields include `years_of_experience` (required), professional fields, `skills`, `availability_slots`, `preferred_session_duration`, `session_mode`, `accepting_bookings`, URLs, and capacity. Returns `201`; an existing profile returns `409`.

### `GET /mentors/profile`

Mentor only. Returns the current Mentor's own professional profile, or `404` when onboarding has not created one yet.

### `PUT /mentors/profile`

Mentor or Admin. Replaces the managed profile, skills, and availability in one transaction. Admins supply `user_id`. Returns `200`.

### `DELETE /mentors/profile`

Mentor or Admin. Deletes the managed Mentor profile. Admins supply `user_id`. Returns `200`.

## Bookings

### `POST /bookings`

Student only. Student identity always comes from the session.

```json
{
  "mentorId": 12,
  "topic": "System Design",
  "preferredDate": "2027-08-10",
  "preferredTime": "18:00",
  "durationMinutes": 45,
  "sessionMode": "Online",
  "message": "I would like backend interview guidance."
}
```

Returns `201`. Duplicate Pending requests return `409`.

### `GET /bookings/my`

Student only. Returns the Student's bookings as a flat newest-first list.

### `GET /bookings/student`

Student only. Returns the Student's bookings grouped under `Pending`, `Accepted`, `Completed`, `Rejected`, and `Cancelled`.

### `GET /bookings/mentor`

Mentor only. Returns assigned bookings grouped by status and ordered by preferred date/time.

### `GET /bookings/:id`

Student owner, assigned Mentor, or Admin. Returns joined Student, Mentor, Mentor profile, and booking details.

### `PATCH /bookings/:id/status`

Owning Mentor only.

```json
{ "status": "Accepted" }
```

Allowed transitions:

- `Pending -> Accepted`
- `Pending -> Rejected`
- `Accepted -> Completed`

Invalid or racing transitions return `409`.

### `PATCH /bookings/:id/cancel`

Owning Student only. Changes `Pending -> Cancelled`. Returns `200`; all other current states return `409`.

## Discussion Forum

All forum endpoints require a Student or Mentor session.

### `GET /forum/posts`

Returns posts with joined author details and pagination. Filters: `category`, `author` (ID, name, or email), `authorId`, `keyword`, `page`, and `limit`. Sort is `newest`, `oldest`, or `most commented`.

### `GET /forum/posts/:id`

Returns one post with author data and `comment_count`.

### `POST /forum/posts`

```json
{
  "title": "How should I prepare?",
  "body": "I am preparing for backend placements.",
  "category": "Placements"
}
```

Returns `201`. Category must be one of the documented forum categories.

### `PATCH /forum/posts/:id`

Author only. Partially updates `title`, `body`, or `category`; the merged post must remain valid.

### `DELETE /forum/posts/:id`

Author only. Deletes the post; its comments cascade. Returns `200`.

### `GET /forum/posts/:id/comments`

Lists comments oldest first with joined author details.

### `POST /forum/posts/:id/comments`

```json
{ "body": "This is helpful—thank you." }
```

Returns `201`.

### `PATCH /comments/:id`

Comment author only. Requires a nonblank `body`. Returns `200`.

### `DELETE /comments/:id`

Comment author only. Returns `200`.

## Dashboards

### `GET /dashboard/student`

Student only. Returns account data, upcoming Accepted bookings, Pending requests, Completed sessions, recently Cancelled bookings, authored posts, comments received, recommended Mentors, and booking/forum statistics.

### `GET /dashboard/mentor`

Mentor only. Returns account and Mentor profile, assigned Pending bookings, upcoming Accepted sessions, Completed sessions, recent forum activity, and booking/forum statistics.

Dashboard response details and optimization are documented in [DASHBOARD.md](DASHBOARD.md).

## Status Codes

| Code | Meaning |
| --- | --- |
| `200` | Successful read, update, delete, login, or logout |
| `201` | Resource created |
| `400` | Invalid input or identifier |
| `401` | Missing session or invalid credentials |
| `403` | Wrong role or resource ownership |
| `404` | Resource or route not found |
| `409` | Duplicate resource or invalid/racing state transition |
| `500` | Unexpected server failure |
## Meeting Coordination API

All routes require an authenticated session. Mentor ownership and booking state are checked by the
service layer.

### Confirm a session

`PATCH /bookings/:id/confirm`

Confirms a pending booking and atomically stores meeting details. Body fields are `meetingMode`,
`meetingLink`, `meetingLocation`, `mentorContact`, `mentorMessage`, and `meetingNotes`.

### Edit meeting details

`PATCH /bookings/:id/meeting`

Updates an owned accepted booking. Completed bookings cannot be changed.

### Complete a session

`PATCH /bookings/:id/complete`

Completes an accepted booking only after its scheduled end time. The server calculates the end from
`preferred_date`, `preferred_time`, and `duration_minutes`.

Booking detail, list, and dashboard responses include a `meeting` object plus `session_end_at` and
`can_complete`. `meeting.private_notes` is returned only to the owning mentor or an administrator.
