-- Final backend release indexes
-- Safe to run after the booking, mentor-profile, and discussion-forum migrations.

BEGIN;

-- users.email already owns a unique index through its UNIQUE constraint.
DROP INDEX IF EXISTS idx_users_email;

CREATE INDEX IF NOT EXISTS idx_mentor_profiles_recommendations
    ON mentor_profiles(accepting_bookings, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_student_dashboard
    ON bookings(student_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_mentor_dashboard
    ON bookings(mentor_id, status, preferred_date, preferred_time);

CREATE INDEX IF NOT EXISTS idx_forum_posts_author_created
    ON forum_posts(author_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_forum_comments_post_created
    ON forum_comments(post_id, created_at DESC);

COMMIT;
