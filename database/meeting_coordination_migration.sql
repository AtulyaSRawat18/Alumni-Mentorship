-- Meeting coordination workflow for confirmed mentorship sessions.
-- Safe to run after the booking system migrations.

BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'meeting_mode_enum') THEN
        CREATE TYPE meeting_mode_enum AS ENUM (
            'Google Meet',
            'Zoom',
            'Microsoft Teams',
            'Phone Call',
            'In Person',
            'Other'
        );
    END IF;
END;
$$;

ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS meeting_mode meeting_mode_enum,
    ADD COLUMN IF NOT EXISTS meeting_link VARCHAR(1000),
    ADD COLUMN IF NOT EXISTS meeting_location VARCHAR(500),
    ADD COLUMN IF NOT EXISTS mentor_contact VARCHAR(500),
    ADD COLUMN IF NOT EXISTS mentor_message VARCHAR(500),
    ADD COLUMN IF NOT EXISTS meeting_last_updated TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS meeting_notes TEXT,
    ADD COLUMN IF NOT EXISTS last_modified_by INTEGER;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'bookings_last_modified_by_fk'
    ) THEN
        ALTER TABLE bookings
            ADD CONSTRAINT bookings_last_modified_by_fk
            FOREIGN KEY (last_modified_by) REFERENCES users(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'bookings_mentor_message_length_check'
    ) THEN
        ALTER TABLE bookings
            ADD CONSTRAINT bookings_mentor_message_length_check
            CHECK (mentor_message IS NULL OR char_length(mentor_message) <= 500);
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION set_meeting_last_updated()
RETURNS TRIGGER AS $$
BEGIN
    IF ROW(
        NEW.meeting_mode,
        NEW.meeting_link,
        NEW.meeting_location,
        NEW.mentor_contact,
        NEW.mentor_message,
        NEW.meeting_notes
    ) IS DISTINCT FROM ROW(
        OLD.meeting_mode,
        OLD.meeting_link,
        OLD.meeting_location,
        OLD.mentor_contact,
        OLD.mentor_message,
        OLD.meeting_notes
    ) THEN
        NEW.meeting_last_updated = CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_bookings_set_meeting_last_updated ON bookings;
CREATE TRIGGER trg_bookings_set_meeting_last_updated
BEFORE UPDATE OF meeting_mode, meeting_link, meeting_location, mentor_contact, mentor_message, meeting_notes
ON bookings
FOR EACH ROW
EXECUTE FUNCTION set_meeting_last_updated();

CREATE INDEX IF NOT EXISTS idx_bookings_last_modified_by ON bookings(last_modified_by);

COMMIT;
