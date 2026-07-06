# Dashboard Architecture

The Dashboard is a read-only composition layer over Authentication, Mentor Profiles, Bookings, and the Discussion Forum. It introduces no database tables and does not bypass existing domain rules.

## Data Flow

```text
Dashboard Route -> Dashboard Controller -> Dashboard Service
                                             |  |  |  |
                                             v  v  v  v
                                      Auth / Booking / Mentor / Forum Services
                                             |
                                             v
                                      Existing Repositories -> PostgreSQL
```

Routes enforce authentication and the required Student or Mentor role. The Dashboard Service repeats the role assertion, calls existing domain services, and reshapes results for frontend rendering. It never imports Models directly. The controller only builds the HTTP response.

## Common Response

Both endpoints return `profile`, `bookings`, `forum`, `recommended_mentors`, and `statistics` inside a `dashboard` object. `profile.account` is the authenticated user. `profile.mentor_profile` contains the joined professional profile for Mentors and is `null` for Students because no separate Student profile table exists.

## Student Aggregation

- Current account from the Auth Service.
- Future Accepted, Pending, Completed, and five recent Cancelled bookings from the Booking Service.
- Five recent authored posts and five recent comments from other users on those posts.
- Five newest Mentor profiles currently accepting bookings.
- SQL-backed booking and authored forum activity totals.

## Mentor Aggregation

- Current account and Mentor profile resolved from the session user ID.
- Assigned Pending, future Accepted, and Completed bookings.
- Five recent platform discussions and five recent comments from other users on the Mentor's posts.
- Distinct Students mentored, booking status counts, and authored forum activity totals.

## Aggregation Strategy

Independent service calls run through `Promise.all`, so latency is bounded by the slowest module query group rather than the sum of all calls. Widget arrays and statistics are separate: arrays contain joined render-ready records, while aggregate SQL keeps totals accurate if widget limits change.

Booking totals use `COUNT(*) FILTER (WHERE ...)`. Mentor totals use `COUNT(DISTINCT student_id) FILTER (WHERE status = 'Completed')`. Forum post/comment counts use two scalar aggregates in one round trip. Comments received join `forum_comments` to the current user's `forum_posts` and exclude self-comments.

## SQL Optimization

Existing indexes support the dashboard workload:

- Booking Student/Mentor foreign keys, status, and preferred date.
- Mentor accepting-bookings and discovery ordering fields.
- Forum post author and descending creation time.
- Forum comment post, author, and descending creation time.

All runtime values are parameterized. Avoiding one cross-domain mega-query preserves repository boundaries and lets each module evolve independently.

## Security

- `GET /dashboard/student` requires a Student session.
- `GET /dashboard/mentor` requires a Mentor session.
- Admins and the opposite role receive `403`.
- User identity always comes from the session; neither endpoint accepts a user ID.
