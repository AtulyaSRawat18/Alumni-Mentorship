-- Booking System Milestone 2 migration
-- Adds the non-destructive cancellation state to an existing database.

BEGIN;

ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings
    ADD CONSTRAINT bookings_status_check
    CHECK (status IN ('Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled'));

COMMIT;
