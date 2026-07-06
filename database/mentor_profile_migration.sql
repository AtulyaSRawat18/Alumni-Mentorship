-- Mentor Profile module migration
-- Run after database/schema.sql if your database already has the original schema.

BEGIN;

ALTER TABLE mentor_profiles
    ALTER COLUMN domain DROP NOT NULL,
    ALTER COLUMN bio DROP NOT NULL,
    ALTER COLUMN availability DROP NOT NULL;

ALTER TABLE mentor_profiles
    ADD COLUMN IF NOT EXISTS profile_photo_url VARCHAR(500),
    ADD COLUMN IF NOT EXISTS headline VARCHAR(160),
    ADD COLUMN IF NOT EXISTS professional_summary TEXT,
    ADD COLUMN IF NOT EXISTS company VARCHAR(150),
    ADD COLUMN IF NOT EXISTS "current_role" VARCHAR(150),
    ADD COLUMN IF NOT EXISTS industry VARCHAR(120),
    ADD COLUMN IF NOT EXISTS location VARCHAR(150),
    ADD COLUMN IF NOT EXISTS university VARCHAR(150),
    ADD COLUMN IF NOT EXISTS degree VARCHAR(150),
    ADD COLUMN IF NOT EXISTS graduation_year INTEGER,
    ADD COLUMN IF NOT EXISTS mentorship_topics TEXT,
    ADD COLUMN IF NOT EXISTS preferred_session_duration INTEGER,
    ADD COLUMN IF NOT EXISTS session_mode VARCHAR(20),
    ADD COLUMN IF NOT EXISTS accepting_bookings BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS max_active_mentees INTEGER,
    ADD COLUMN IF NOT EXISTS github_url VARCHAR(500),
    ADD COLUMN IF NOT EXISTS portfolio_url VARCHAR(500);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'mentor_profiles_graduation_year_check'
    ) THEN
        ALTER TABLE mentor_profiles
            ADD CONSTRAINT mentor_profiles_graduation_year_check
            CHECK (graduation_year IS NULL OR graduation_year BETWEEN 1900 AND 2100);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'mentor_profiles_preferred_session_duration_check'
    ) THEN
        ALTER TABLE mentor_profiles
            ADD CONSTRAINT mentor_profiles_preferred_session_duration_check
            CHECK (preferred_session_duration IS NULL OR preferred_session_duration IN (30, 45, 60));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'mentor_profiles_session_mode_check'
    ) THEN
        ALTER TABLE mentor_profiles
            ADD CONSTRAINT mentor_profiles_session_mode_check
            CHECK (session_mode IS NULL OR session_mode IN ('Online', 'Offline', 'Hybrid'));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'mentor_profiles_max_active_mentees_check'
    ) THEN
        ALTER TABLE mentor_profiles
            ADD CONSTRAINT mentor_profiles_max_active_mentees_check
            CHECK (max_active_mentees IS NULL OR max_active_mentees >= 0);
    END IF;
END;
$$;

-- Stores multiple technical skills for each mentor profile.
CREATE TABLE IF NOT EXISTS mentor_skills (
    id SERIAL PRIMARY KEY,
    mentor_profile_id INTEGER NOT NULL,
    skill_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT mentor_skills_profile_id_fk
        FOREIGN KEY (mentor_profile_id)
        REFERENCES mentor_profiles(id)
        ON DELETE CASCADE,
    CONSTRAINT mentor_skills_name_not_blank_check CHECK (length(trim(skill_name)) > 0),
    CONSTRAINT mentor_skills_profile_skill_unique UNIQUE (mentor_profile_id, skill_name)
);

-- Stores weekly recurring availability slots for mentor profiles.
CREATE TABLE IF NOT EXISTS mentor_availability (
    id SERIAL PRIMARY KEY,
    mentor_profile_id INTEGER NOT NULL,
    day_of_week VARCHAR(10) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT mentor_availability_profile_id_fk
        FOREIGN KEY (mentor_profile_id)
        REFERENCES mentor_profiles(id)
        ON DELETE CASCADE,
    CONSTRAINT mentor_availability_day_check
        CHECK (day_of_week IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')),
    CONSTRAINT mentor_availability_time_check CHECK (start_time < end_time)
);

CREATE INDEX IF NOT EXISTS idx_mentor_skills_skill_name ON mentor_skills(skill_name);
CREATE INDEX IF NOT EXISTS idx_mentor_skills_profile_id ON mentor_skills(mentor_profile_id);
CREATE INDEX IF NOT EXISTS idx_mentor_availability_profile_id ON mentor_availability(mentor_profile_id);
CREATE INDEX IF NOT EXISTS idx_mentor_profiles_company ON mentor_profiles(company);
CREATE INDEX IF NOT EXISTS idx_mentor_profiles_industry ON mentor_profiles(industry);
CREATE INDEX IF NOT EXISTS idx_mentor_profiles_location ON mentor_profiles(location);
CREATE INDEX IF NOT EXISTS idx_mentor_profiles_years_of_experience ON mentor_profiles(years_of_experience);
CREATE INDEX IF NOT EXISTS idx_mentor_profiles_accepting_bookings ON mentor_profiles(accepting_bookings);
CREATE INDEX IF NOT EXISTS idx_mentor_profiles_graduation_year ON mentor_profiles(graduation_year);

COMMIT;
