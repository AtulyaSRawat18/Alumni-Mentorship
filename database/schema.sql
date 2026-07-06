-- Database: alumni_platform
-- PostgreSQL 15+

DROP TABLE IF EXISTS forum_comments CASCADE;
DROP TABLE IF EXISTS forum_posts CASCADE;
DROP TABLE IF EXISTS comments CASCADE;
DROP TABLE IF EXISTS posts CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS mentor_availability CASCADE;
DROP TABLE IF EXISTS mentor_skills CASCADE;
DROP TABLE IF EXISTS mentor_profiles CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TYPE IF EXISTS meeting_mode_enum CASCADE;
DROP FUNCTION IF EXISTS set_updated_at() CASCADE;
DROP FUNCTION IF EXISTS set_meeting_last_updated() CASCADE;
DROP FUNCTION IF EXISTS enforce_mentor_profile_user_role() CASCADE;
DROP FUNCTION IF EXISTS enforce_booking_user_roles() CASCADE;

CREATE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TYPE meeting_mode_enum AS ENUM (
    'Google Meet',
    'Zoom',
    'Microsoft Teams',
    'Phone Call',
    'In Person',
    'Other'
);

CREATE FUNCTION set_meeting_last_updated()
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

CREATE FUNCTION enforce_mentor_profile_user_role()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM users
        WHERE id = NEW.user_id
          AND role = 'Mentor'
    ) THEN
        RAISE EXCEPTION 'mentor_profiles.user_id must reference a user with role Mentor';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION enforce_booking_user_roles()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM users
        WHERE id = NEW.student_id
          AND role = 'Student'
    ) THEN
        RAISE EXCEPTION 'bookings.student_id must reference a user with role Student';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM users
        WHERE id = NEW.mentor_id
          AND role = 'Mentor'
    ) THEN
        RAISE EXCEPTION 'bookings.mentor_id must reference a user with role Mentor';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Stores all platform accounts, including students, mentors, and admins.
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT users_role_check CHECK (role IN ('Student', 'Mentor', 'Admin')),
    CONSTRAINT users_email_not_blank_check CHECK (length(trim(email)) > 0),
    CONSTRAINT users_full_name_not_blank_check CHECK (length(trim(full_name)) > 0),
    CONSTRAINT users_password_hash_not_blank_check CHECK (length(trim(password_hash)) > 0)
);

-- Stores mentor-specific profile details, one profile per mentor account.
CREATE TABLE mentor_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE,
    domain VARCHAR(100),
    years_of_experience INTEGER NOT NULL,
    bio TEXT,
    availability TEXT,
    profile_photo_url VARCHAR(500),
    headline VARCHAR(160),
    professional_summary TEXT,
    company VARCHAR(150),
    "current_role" VARCHAR(150),
    industry VARCHAR(120),
    location VARCHAR(150),
    university VARCHAR(150),
    degree VARCHAR(150),
    graduation_year INTEGER,
    mentorship_topics TEXT,
    preferred_session_duration INTEGER,
    session_mode VARCHAR(20),
    accepting_bookings BOOLEAN NOT NULL DEFAULT TRUE,
    max_active_mentees INTEGER,
    linkedin_url VARCHAR(500),
    github_url VARCHAR(500),
    portfolio_url VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT mentor_profiles_user_id_fk
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,
    CONSTRAINT mentor_profiles_years_of_experience_check
        CHECK (years_of_experience >= 0),
    CONSTRAINT mentor_profiles_domain_not_blank_check
        CHECK (domain IS NULL OR length(trim(domain)) > 0),
    CONSTRAINT mentor_profiles_bio_not_blank_check
        CHECK (bio IS NULL OR length(trim(bio)) > 0),
    CONSTRAINT mentor_profiles_availability_not_blank_check
        CHECK (availability IS NULL OR length(trim(availability)) > 0),
    CONSTRAINT mentor_profiles_graduation_year_check
        CHECK (graduation_year IS NULL OR graduation_year BETWEEN 1900 AND 2100),
    CONSTRAINT mentor_profiles_preferred_session_duration_check
        CHECK (preferred_session_duration IS NULL OR preferred_session_duration IN (30, 45, 60)),
    CONSTRAINT mentor_profiles_session_mode_check
        CHECK (session_mode IS NULL OR session_mode IN ('Online', 'Offline', 'Hybrid')),
    CONSTRAINT mentor_profiles_max_active_mentees_check
        CHECK (max_active_mentees IS NULL OR max_active_mentees >= 0)
);

-- Stores multiple technical skills for each mentor profile.
CREATE TABLE mentor_skills (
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
CREATE TABLE mentor_availability (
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

-- Stores mentorship session requests from students to alumni mentors.
CREATE TABLE bookings (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL,
    mentor_id INTEGER NOT NULL,
    topic VARCHAR(150) NOT NULL,
    preferred_date DATE NOT NULL,
    preferred_time TIME NOT NULL,
    duration_minutes INTEGER NOT NULL,
    session_mode VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    meeting_mode meeting_mode_enum,
    meeting_link VARCHAR(1000),
    meeting_location VARCHAR(500),
    mentor_contact VARCHAR(500),
    mentor_message VARCHAR(500),
    meeting_last_updated TIMESTAMPTZ,
    meeting_notes TEXT,
    last_modified_by INTEGER,
    status VARCHAR(20) NOT NULL DEFAULT 'Pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT bookings_student_id_fk
        FOREIGN KEY (student_id)
        REFERENCES users(id)
        ON DELETE CASCADE,
    CONSTRAINT bookings_mentor_id_fk
        FOREIGN KEY (mentor_id)
        REFERENCES users(id)
        ON DELETE CASCADE,
    CONSTRAINT bookings_last_modified_by_fk
        FOREIGN KEY (last_modified_by)
        REFERENCES users(id)
        ON DELETE SET NULL,
    CONSTRAINT bookings_status_check
        CHECK (status IN ('Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled')),
    CONSTRAINT bookings_student_mentor_different_check
        CHECK (student_id <> mentor_id),
    CONSTRAINT bookings_topic_not_blank_check
        CHECK (length(trim(topic)) > 0),
    CONSTRAINT bookings_message_not_blank_check
        CHECK (length(trim(message)) > 0),
    CONSTRAINT bookings_duration_minutes_check
        CHECK (duration_minutes IN (30, 45, 60)),
    CONSTRAINT bookings_session_mode_check
        CHECK (session_mode IN ('Online', 'Offline', 'Hybrid')),
    CONSTRAINT bookings_mentor_message_length_check
        CHECK (mentor_message IS NULL OR char_length(mentor_message) <= 500)
);

-- Stores discussion topics created by students and mentors.
CREATE TABLE forum_posts (
    post_id SERIAL PRIMARY KEY,
    author_id INTEGER NOT NULL,
    title VARCHAR(200) NOT NULL,
    body TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT forum_posts_author_id_fk
        FOREIGN KEY (author_id)
        REFERENCES users(id)
        ON DELETE CASCADE,
    CONSTRAINT forum_posts_title_not_blank_check CHECK (length(trim(title)) > 0),
    CONSTRAINT forum_posts_body_not_blank_check CHECK (length(trim(body)) > 0),
    CONSTRAINT forum_posts_category_check CHECK (category IN (
        'Career Guidance', 'Internships', 'Higher Studies', 'Open Source',
        'Competitive Programming', 'Cybersecurity', 'AI / ML',
        'Web Development', 'General Discussion', 'Placements'
    ))
);

-- Stores comments belonging to forum posts.
CREATE TABLE forum_comments (
    comment_id SERIAL PRIMARY KEY,
    post_id INTEGER NOT NULL,
    author_id INTEGER NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT forum_comments_post_id_fk
        FOREIGN KEY (post_id)
        REFERENCES forum_posts(post_id)
        ON DELETE CASCADE,
    CONSTRAINT forum_comments_author_id_fk
        FOREIGN KEY (author_id)
        REFERENCES users(id)
        ON DELETE CASCADE,
    CONSTRAINT forum_comments_body_not_blank_check CHECK (length(trim(body)) > 0)
);

CREATE TRIGGER trg_users_set_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_mentor_profiles_set_updated_at
BEFORE UPDATE ON mentor_profiles
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_bookings_set_updated_at
BEFORE UPDATE ON bookings
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_bookings_set_meeting_last_updated
BEFORE UPDATE OF meeting_mode, meeting_link, meeting_location, mentor_contact, mentor_message, meeting_notes
ON bookings
FOR EACH ROW
EXECUTE FUNCTION set_meeting_last_updated();

CREATE TRIGGER trg_forum_posts_set_updated_at
BEFORE UPDATE ON forum_posts
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_forum_comments_set_updated_at
BEFORE UPDATE ON forum_comments
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_mentor_profiles_enforce_user_role
BEFORE INSERT OR UPDATE OF user_id ON mentor_profiles
FOR EACH ROW
EXECUTE FUNCTION enforce_mentor_profile_user_role();

CREATE TRIGGER trg_bookings_enforce_user_roles
BEFORE INSERT OR UPDATE OF student_id, mentor_id ON bookings
FOR EACH ROW
EXECUTE FUNCTION enforce_booking_user_roles();

CREATE INDEX idx_mentor_profiles_domain ON mentor_profiles(domain);
CREATE INDEX idx_mentor_profiles_company ON mentor_profiles(company);
CREATE INDEX idx_mentor_profiles_industry ON mentor_profiles(industry);
CREATE INDEX idx_mentor_profiles_location ON mentor_profiles(location);
CREATE INDEX idx_mentor_profiles_years_of_experience ON mentor_profiles(years_of_experience);
CREATE INDEX idx_mentor_profiles_accepting_bookings ON mentor_profiles(accepting_bookings);
CREATE INDEX idx_mentor_profiles_recommendations ON mentor_profiles(accepting_bookings, created_at DESC);
CREATE INDEX idx_mentor_profiles_graduation_year ON mentor_profiles(graduation_year);
CREATE INDEX idx_mentor_skills_skill_name ON mentor_skills(skill_name);
CREATE INDEX idx_mentor_skills_profile_id ON mentor_skills(mentor_profile_id);
CREATE INDEX idx_mentor_availability_profile_id ON mentor_availability(mentor_profile_id);
CREATE INDEX idx_bookings_student_id ON bookings(student_id);
CREATE INDEX idx_bookings_mentor_id ON bookings(mentor_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_preferred_date ON bookings(preferred_date);
CREATE INDEX idx_bookings_student_dashboard ON bookings(student_id, status, created_at DESC);
CREATE INDEX idx_bookings_mentor_dashboard ON bookings(mentor_id, status, preferred_date, preferred_time);
CREATE INDEX idx_bookings_last_modified_by ON bookings(last_modified_by);
CREATE UNIQUE INDEX idx_bookings_unique_pending_request
    ON bookings(student_id, mentor_id, lower(topic), preferred_date)
    WHERE status = 'Pending';
CREATE INDEX idx_forum_posts_author_id ON forum_posts(author_id);
CREATE INDEX idx_forum_posts_category ON forum_posts(category);
CREATE INDEX idx_forum_posts_created_at ON forum_posts(created_at DESC);
CREATE INDEX idx_forum_posts_author_created ON forum_posts(author_id, created_at DESC);
CREATE INDEX idx_forum_posts_search ON forum_posts USING GIN (
    to_tsvector('simple', title || ' ' || body)
);
CREATE INDEX idx_forum_comments_post_id ON forum_comments(post_id);
CREATE INDEX idx_forum_comments_author_id ON forum_comments(author_id);
CREATE INDEX idx_forum_comments_created_at ON forum_comments(created_at DESC);
CREATE INDEX idx_forum_comments_post_created ON forum_comments(post_id, created_at DESC);
