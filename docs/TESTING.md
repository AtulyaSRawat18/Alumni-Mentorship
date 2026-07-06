# Backend Testing Guide

## Prerequisites

1. Configure `.env` from `.env.example`.
2. Create the PostgreSQL database and apply `schema.sql`, or apply migrations in the order listed in `DATABASE.md`.
3. Start the API with `npm start`.
4. Confirm `GET /health` returns `200`.

Postman collections are included for Booking Milestones 1–2 and the Discussion Forum. Postman retains the session cookie after login.

## Manual Release Checklist

### Authentication and security

- Register a Student and Mentor; expect `201`.
- Attempt Admin public signup; expect `400`.
- Register a duplicate email; expect `409`.
- Login with incorrect password; expect `401` without revealing whether the email exists.
- Login successfully and call `/auth/me`; expect the current user without a password hash.
- Call protected endpoints without a cookie; expect `401`.
- Call a role-incompatible dashboard; expect `403`.
- Logout and confirm the prior cookie no longer authorizes requests.

### Mentor profiles

- Create a Mentor profile with experience, skills, and availability; expect `201`.
- Attempt a second profile for the same Mentor; expect `409`.
- Verify search, industry, skill, session-mode, accepting, sorting, and pagination filters.
- Update the profile and confirm skills/availability are replaced atomically.
- Confirm a Mentor cannot target another user's profile using `user_id`.

### Booking lifecycle

- Student creates a valid future booking; expect `Pending` and `201`.
- Repeat the same Mentor/topic/date; expect `409`.
- Attempt creation as Mentor; expect `403`.
- Assigned Mentor changes `Pending -> Accepted`; expect `200`.
- Assigned Mentor changes `Accepted -> Completed`; expect `200`.
- Attempt to modify Completed; expect `409`.
- For a separate Pending booking, verify `Pending -> Rejected`.
- For another Pending booking, verify owning Student can cancel and another Student cannot.
- Verify Student/Mentor dashboard lists and joined details expose only authorized records.

### Discussion Forum

- Create and read a post in every valid category.
- Reject blank title/body and invalid category with `400`.
- Test category, author, keyword, newest, oldest, and most-commented queries.
- Add, edit, and delete a comment as its author.
- Attempt to edit/delete another user's post or comment; expect `403`.
- Delete a post and verify its comments are removed by cascade.

### Dashboards

- Student dashboard contains account, booking widgets, authored posts, comments received, recommendations, and statistics.
- Mentor dashboard contains account/profile, assigned booking widgets, recent forum activity, and statistics.
- Confirm future Accepted bookings are sorted chronologically.
- Confirm counts represent all records rather than only five-item widgets.

## Example Requests

### Login and save a cookie with curl

```bash
curl -i -c cookies.txt -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@example.com","password":"StrongPass123!"}'
```

### Create a booking

```bash
curl -b cookies.txt -X POST http://localhost:3000/bookings \
  -H "Content-Type: application/json" \
  -d '{
    "mentorId": 4,
    "topic": "System Design",
    "preferredDate": "2027-08-10",
    "preferredTime": "18:00",
    "durationMinutes": 45,
    "sessionMode": "Online",
    "message": "I would like interview guidance."
  }'
```

Expected creation response:

```json
{
  "success": true,
  "message": "Booking request created successfully.",
  "booking": { "booking_id": 1, "status": "Pending" }
}
```

### Complete an Accepted booking

```bash
curl -b mentor-cookies.txt -X PATCH http://localhost:3000/bookings/1/status \
  -H "Content-Type: application/json" \
  -d '{"status":"Completed"}'
```

### Search forum posts

```bash
curl -b cookies.txt \
  "http://localhost:3000/forum/posts?category=Career%20Guidance&keyword=interview&sort=most%20commented"
```

### Load a dashboard

```bash
curl -b cookies.txt http://localhost:3000/dashboard/student
```

## Common Error Cases

| Scenario | Expected status |
| --- | --- |
| Missing session | `401` |
| Authenticated wrong role | `403` |
| Malformed ID or invalid body/query | `400` |
| Missing profile, post, comment, or booking | `404` |
| Duplicate email or Pending booking | `409` |
| Invalid booking transition | `409` |
| Unexpected database/infrastructure failure | `500` with generic production message |

## Verification Performed for This Release

- PostgreSQL connection succeeded.
- All five migrations applied successfully to the configured older database.
- A disposable end-to-end scenario passed through signup, login, Mentor profile creation, booking creation, acceptance, completion, forum post/comment creation, both dashboards, and wrong-role denial.
- Temporary release-test users were deleted afterward; dependent data was removed by foreign-key cascades.
## Meeting Coordination Tests

Run `npm test` to verify meeting-mode requirements, URL/contact validation, markup rejection,
mentor ownership, student private-note isolation, transactional confirmation, and completion-time
enforcement. Run `npm run build` after frontend changes.
