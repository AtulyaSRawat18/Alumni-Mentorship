-- Booking System Milestone 1 migration
-- Run after database/schema.sql if your database already has the earlier bookings table.

BEGIN;

ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS topic VARCHAR(150),
    ADD COLUMN IF NOT EXISTS preferred_time TIME,
    ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
    ADD COLUMN IF NOT EXISTS session_mode VARCHAR(20);

UPDATE bookings
SET
    topic = COALESCE(NULLIF(topic, ''), 'General Mentorship'),
    preferred_time = COALESCE(preferred_time, preferred_date::TIMESTAMP::TIME),
    duration_minutes = COALESCE(duration_minutes, 45),
    session_mode = COALESCE(session_mode, 'Online')
WHERE topic IS NULL
   OR topic = ''
   OR preferred_time IS NULL
   OR duration_minutes IS NULL
   OR session_mode IS NULL;

ALTER TABLE bookings
    ALTER COLUMN preferred_date TYPE DATE USING preferred_date::DATE,
    ALTER COLUMN topic SET NOT NULL,
    ALTER COLUMN preferred_time SET NOT NULL,
    ALTER COLUMN duration_minutes SET NOT NULL,
    ALTER COLUMN session_mode SET NOT NULL,
    ALTER COLUMN status SET DEFAULT 'Pending';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'bookings_topic_not_blank_check'
    ) THEN
        ALTER TABLE bookings
            ADD CONSTRAINT bookings_topic_not_blank_check
            CHECK (length(trim(topic)) > 0);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'bookings_duration_minutes_check'
    ) THEN
        ALTER TABLE bookings
            ADD CONSTRAINT bookings_duration_minutes_check
            CHECK (duration_minutes IN (30, 45, 60));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'bookings_session_mode_check'
    ) THEN
        ALTER TABLE bookings
            ADD CONSTRAINT bookings_session_mode_check
            CHECK (session_mode IN ('Online', 'Offline', 'Hybrid'));
    END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_preferred_date ON bookings(preferred_date);
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_unique_pending_request
    ON bookings(student_id, mentor_id, lower(topic), preferred_date)
    WHERE status = 'Pending';

COMMIT;
