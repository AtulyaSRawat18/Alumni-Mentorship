# Database Design

The platform uses PostgreSQL 15 or later. `database/schema.sql` is the canonical fresh-install schema; migrations upgrade an existing project database without recreating it.

## Relationships

```text
users
  |-- 0..1 mentor_profiles
  |        |-- * mentor_skills
  |        `-- * mentor_availability
  |
  |-- * bookings as Student
  |-- * bookings as Mentor
  |-- * forum_posts
  `-- * forum_comments

forum_posts
  `-- * forum_comments
```

## Tables

### `users`

Stores account identity, unique email, bcrypt password hash, role, and timestamps. Role is restricted to Student, Mentor, or Admin. Public signup permits only Student and Mentor.

### `mentor_profiles`

One-to-one professional profile for a Mentor account. Contains headline, summary, company, current role, industry, education, experience, mentoring preferences, accepting-bookings state, capacity, external links, and timestamps. `user_id` is unique and references `users` with cascade deletion.

### `mentor_skills`

Normalized one-to-many skill list for a Mentor profile. Duplicate `(mentor_profile_id, skill_name)` pairs are prohibited. Deleting a profile cascades to skills.

### `mentor_availability`

Recurring weekly availability slots. Weekdays are allowlisted and `start_time < end_time` is enforced. Deleting a profile cascades to slots.

### `bookings`

Connects one Student account to one Mentor account. Stores topic, message, preferred date/time, duration, session mode, lifecycle status, and timestamps.

Status is restricted to `Pending`, `Accepted`, `Rejected`, `Completed`, or `Cancelled`. Student and Mentor must differ. Database triggers verify the participant account roles. A partial unique index prevents duplicate Pending bookings for the same Student, Mentor, case-insensitive topic, and date.

### `forum_posts`

Stores author, title, body, category, and timestamps. Category is constrained to the application allowlist. Blank titles/bodies are rejected. A GIN full-text index supports keyword search across title and body.

### `forum_comments`

Stores post, author, body, and timestamps. Comments reference posts and users; deleting a post cascades to its comments. Blank bodies are rejected.

## Constraints and Integrity

- Foreign keys maintain all ownership relationships.
- Unique email and one-profile-per-Mentor constraints prevent duplication.
- Role triggers ensure Mentor profiles and booking participants reference the correct user roles.
- Check constraints enforce roles, booking states, duration, mode, categories, weekdays, nonblank content, experience/capacity bounds, and valid time intervals.
- `set_updated_at()` triggers maintain modification timestamps.
- Service validation supplies friendly errors; constraints remain the final defense against race conditions and non-API writes.

## Indexes

### Identity and profiles

- Unique user email index supplied by the `UNIQUE` constraint.
- Mentor discovery indexes for domain, company, industry, location, experience, graduation year, and accepting-bookings state.
- Composite `(accepting_bookings, created_at DESC)` index for recommendations.
- Skill name/profile and availability profile indexes.

### Bookings

- Student, Mentor, status, and preferred-date indexes.
- Student dashboard: `(student_id, status, created_at DESC)`.
- Mentor dashboard: `(mentor_id, status, preferred_date, preferred_time)`.
- Partial unique Pending-request index.

### Forum

- Post category, author, and creation-time indexes.
- Composite `(author_id, created_at DESC)` for personal activity.
- GIN full-text search index over title and body.
- Comment post, author, and creation-time indexes.
- Composite `(post_id, created_at DESC)` for recent comments received.

## Aggregate Queries

Booking statistics use `COUNT(*) FILTER (WHERE ...)` and Mentor Student totals use filtered `COUNT(DISTINCT student_id)`. Forum activity uses scalar count subqueries in one round trip. Post comment counts use `LEFT JOIN`, `COUNT`, and `GROUP BY`. These keep dashboard totals in PostgreSQL and avoid loading rows solely to count them.

## Migrations

Apply to an older database in this order:

1. `mentor_profile_migration.sql`
2. `booking_creation_migration.sql`
3. `booking_management_migration.sql`
4. `discussion_forum_migration.sql`
5. `backend_release_optimization_migration.sql`

The discussion migration is non-destructive and leaves legacy `posts/comments` tables untouched if they existed. New application code exclusively uses `forum_posts/forum_comments`.
## Meeting Coordination Extension

Apply `database/meeting_coordination_migration.sql` after the booking migrations. It adds the
`meeting_mode_enum`, meeting connection and instruction fields, a `last_modified_by` mentor
reference, and a trigger-maintained `meeting_last_updated` timestamp. The migration is idempotent
and retains existing booking records.
