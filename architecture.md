# Architecture

## Overview

The Alumni Mentorship Platform is a full-stack React application with an Express REST API,
PostgreSQL persistence, and server-side session authentication. The same environment-driven code
runs locally or as a Vercel frontend, Render API, and Neon PostgreSQL deployment.

## Tech Stack

| Layer | Technology | Why |
| --- | --- | --- |
| Frontend | React + Vite | Component-based responsive browser application |
| Backend | Node.js + Express | Simple, industry relevant |
| Database | PostgreSQL | Proper relational database |
| Authentication | Build basic session auth yourself | Understand principles |
| API | REST | Simpler than GraphQL |
| Version Control | Git | Essential |
| Deployment | Vercel + Render + Neon | Managed frontend, API, and PostgreSQL infrastructure |

## High-Level Flow

```text
Browser
  |
  | HTML/CSS/JS fetch requests
  v
Node.js + Express REST API
  |
  | SQL queries through PostgreSQL driver
  v
PostgreSQL database
```

## Main Modules

### Frontend

The frontend should live in `frontend/` and use plain HTML, CSS, and Vanilla JS.

Expected pages:

- `index.html` for login/register entry or dashboard redirect.
- `mentors.html` for browsing mentor profiles.
- `bookings.html` for student booking requests and mentor request management.
- `forum.html` for posts and comments.
- `dashboard.html` for summary and management views.

Expected asset structure:

```text
frontend/
  index.html
  mentors.html
  bookings.html
  forum.html
  dashboard.html
  css/
    styles.css
  js/
    api.js
    auth.js
    mentors.js
    bookings.js
    forum.js
    dashboard.js
```

### Backend

The backend should live in `backend/` and use Node.js with Express.

Expected responsibilities:

- Serve REST API routes.
- Manage sessions and authentication.
- Validate request bodies.
- Query PostgreSQL.
- Return JSON responses to the frontend.

Suggested structure:

```text
backend/
  src/
    app.js
    server.js
    config/
      database.js
      session.js
    middleware/
      require_auth.js
      require_role.js
      error_handler.js
    routes/
      auth_routes.js
      mentor_routes.js
      booking_routes.js
      post_routes.js
      comment_routes.js
      dashboard_routes.js
    controllers/
      auth_controller.js
      mentor_controller.js
      booking_controller.js
      post_controller.js
      comment_controller.js
      dashboard_controller.js
    models/
      user_model.js
      mentor_profile_model.js
      booking_model.js
      post_model.js
      comment_model.js
  package.json
  .env.example
```

## Database

The database files live in `database/`.

- `schema.sql` creates the complete PostgreSQL schema.
- `seed.sql` inserts sample development data.

Database name:

```text
alumni_platform
```

Tables:

- `users`
- `mentor_profiles`
- `bookings`
- `posts`
- `comments`

The dashboard should use queries against existing tables. It does not need its own table.

## REST API Shape

Suggested routes:

```text
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/me

GET    /api/mentors
GET    /api/mentors/:id
POST   /api/mentors/profile
PUT    /api/mentors/profile

GET    /api/bookings
POST   /api/bookings
PATCH  /api/bookings/:id/status

GET    /api/posts
POST   /api/posts
GET    /api/posts/:id
PUT    /api/posts/:id
DELETE /api/posts/:id

POST   /api/posts/:postId/comments
PUT    /api/comments/:id
DELETE /api/comments/:id

GET    /api/dashboard
```

## Authentication Design

Authentication should use basic server-side sessions.

Recommended approach:

- Store password hashes only, never plain text passwords.
- Use a secure hashing library such as `bcrypt`.
- Use `express-session` for session cookies.
- Store the authenticated user ID in the session.
- Use middleware to protect routes.
- Use role middleware for Student, Mentor, and Admin permissions.

## Role Expectations

Student:

- Browse mentors.
- Create booking requests.
- Create discussion posts.
- Comment on posts.

Mentor:

- Manage own mentor profile.
- View and update received booking requests.
- Create discussion posts.
- Comment on posts.

Admin:

- View dashboard summaries.
- Manage users, posts, comments, and platform data if admin features are added.

## Runtime Environments

Local development uses Vite, Express, and a local PostgreSQL instance. Production serves the React
build from Vercel, runs Express on Render, and connects to Neon through `DATABASE_URL`. Environment
variables select origins, database connectivity, proxy trust, and cookie policy without changing
application code.
