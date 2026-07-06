-- Seed data for alumni_platform
-- Run after database/schema.sql.

INSERT INTO users (full_name, email, password_hash, role)
VALUES
    ('Aarav Sharma', 'aarav.sharma@student.example.com', '$2b$12$abcdefghijklmnopqrstuuQ1vN2pR3sT4uV5wX6yZ7aB8cD9eF0gH1', 'Student'),
    ('Meera Iyer', 'meera.iyer@student.example.com', '$2b$12$abcdefghijklmnopqrstuuQ2vN2pR3sT4uV5wX6yZ7aB8cD9eF0gH2', 'Student'),
    ('Rohan Mehta', 'rohan.mehta@student.example.com', '$2b$12$abcdefghijklmnopqrstuuQ3vN2pR3sT4uV5wX6yZ7aB8cD9eF0gH3', 'Student'),
    ('Nisha Kapoor', 'nisha.kapoor@alumni.example.com', '$2b$12$abcdefghijklmnopqrstuuQ4vN2pR3sT4uV5wX6yZ7aB8cD9eF0gH4', 'Mentor'),
    ('Vikram Rao', 'vikram.rao@alumni.example.com', '$2b$12$abcdefghijklmnopqrstuuQ5vN2pR3sT4uV5wX6yZ7aB8cD9eF0gH5', 'Mentor'),
    ('Sara Thomas', 'sara.thomas@alumni.example.com', '$2b$12$abcdefghijklmnopqrstuuQ6vN2pR3sT4uV5wX6yZ7aB8cD9eF0gH6', 'Mentor');

INSERT INTO mentor_profiles (
    user_id,
    domain,
    years_of_experience,
    bio,
    availability,
    linkedin_url
)
VALUES
    (
        (SELECT id FROM users WHERE email = 'nisha.kapoor@alumni.example.com'),
        'Artificial Intelligence',
        8,
        'AI engineer focused on applied machine learning, model evaluation, and responsible deployment.',
        'Weekends, 10:00-13:00 IST',
        'https://www.linkedin.com/in/nisha-kapoor'
    ),
    (
        (SELECT id FROM users WHERE email = 'vikram.rao@alumni.example.com'),
        'Web Development',
        10,
        'Full-stack engineer specializing in scalable web applications, APIs, and engineering leadership.',
        'Tuesdays and Thursdays, 18:00-20:00 IST',
        'https://www.linkedin.com/in/vikram-rao'
    ),
    (
        (SELECT id FROM users WHERE email = 'sara.thomas@alumni.example.com'),
        'Cybersecurity',
        7,
        'Security consultant with experience in application security, threat modeling, and cloud security reviews.',
        'Fridays, 17:00-19:00 IST',
        'https://www.linkedin.com/in/sara-thomas'
    );

INSERT INTO bookings (
    student_id,
    mentor_id,
    topic,
    preferred_date,
    preferred_time,
    duration_minutes,
    session_mode,
    message,
    status
)
VALUES
    (
        (SELECT id FROM users WHERE email = 'aarav.sharma@student.example.com'),
        (SELECT id FROM users WHERE email = 'nisha.kapoor@alumni.example.com'),
        'AI Portfolio Review',
        '2026-07-10',
        '16:00',
        45,
        'Online',
        'I would like guidance on building a strong portfolio for AI internships.',
        'Pending'
    ),
    (
        (SELECT id FROM users WHERE email = 'meera.iyer@student.example.com'),
        (SELECT id FROM users WHERE email = 'vikram.rao@alumni.example.com'),
        'Backend Architecture',
        '2026-07-12',
        '18:30',
        60,
        'Online',
        'Could we discuss backend architecture and API design for my final year project?',
        'Accepted'
    ),
    (
        (SELECT id FROM users WHERE email = 'rohan.mehta@student.example.com'),
        (SELECT id FROM users WHERE email = 'sara.thomas@alumni.example.com'),
        'Application Security Career Path',
        '2026-07-15',
        '17:30',
        45,
        'Hybrid',
        'I want to understand how to start preparing for application security roles.',
        'Pending'
    ),
    (
        (SELECT id FROM users WHERE email = 'aarav.sharma@student.example.com'),
        (SELECT id FROM users WHERE email = 'vikram.rao@alumni.example.com'),
        'Resume Review',
        '2026-07-18',
        '19:00',
        30,
        'Online',
        'I need feedback on my resume for full-stack developer internships.',
        'Completed'
    ),
    (
        (SELECT id FROM users WHERE email = 'meera.iyer@student.example.com'),
        (SELECT id FROM users WHERE email = 'nisha.kapoor@alumni.example.com'),
        'Machine Learning Research',
        '2026-07-20',
        '11:00',
        60,
        'Offline',
        'I am looking for advice on selecting a machine learning research topic.',
        'Rejected'
    );

-- Accepted demo sessions include student-visible coordination details.
UPDATE bookings
SET
    meeting_mode = 'Google Meet',
    meeting_link = 'https://meet.google.com/nalum-demo-session',
    mentor_contact = 'vikram.rao@alumni.example.com',
    mentor_message = 'Your session is confirmed. Please join five minutes early with your project notes ready.',
    meeting_notes = 'Review the project architecture before the call.',
    last_modified_by = mentor_id
WHERE student_id = (SELECT id FROM users WHERE email = 'meera.iyer@student.example.com')
  AND mentor_id = (SELECT id FROM users WHERE email = 'vikram.rao@alumni.example.com')
  AND status = 'Accepted';

INSERT INTO forum_posts (author_id, title, body, category)
VALUES
    (
        (SELECT id FROM users WHERE email = 'aarav.sharma@student.example.com'),
        'How should I prepare for AI internship interviews?',
        'I am comfortable with Python and basic ML. What should I focus on next for internship interviews?',
        'AI / ML'
    ),
    (
        (SELECT id FROM users WHERE email = 'nisha.kapoor@alumni.example.com'),
        'Portfolio tips for students interested in AI',
        'A small set of well-documented projects with clear evaluation metrics is often stronger than many unfinished notebooks.',
        'AI / ML'
    ),
    (
        (SELECT id FROM users WHERE email = 'meera.iyer@student.example.com'),
        'Best practices for API project structure',
        'I am building a full-stack project and would appreciate advice on organizing routes, controllers, and services.',
        'Web Development'
    ),
    (
        (SELECT id FROM users WHERE email = 'vikram.rao@alumni.example.com'),
        'What I look for in junior web developer resumes',
        'Clear project impact, readable code links, and practical debugging experience make a resume stand out.',
        'Career Guidance'
    ),
    (
        (SELECT id FROM users WHERE email = 'rohan.mehta@student.example.com'),
        'Starting point for cybersecurity learning',
        'Should I begin with networking, web security, Linux, or cloud security if my goal is application security?',
        'Cybersecurity'
    );

INSERT INTO forum_comments (post_id, author_id, body)
VALUES
    (
        (SELECT post_id FROM forum_posts WHERE title = 'How should I prepare for AI internship interviews?'),
        (SELECT id FROM users WHERE email = 'nisha.kapoor@alumni.example.com'),
        'Focus on fundamentals, model tradeoffs, data cleaning, and explaining one project deeply.'
    ),
    (
        (SELECT post_id FROM forum_posts WHERE title = 'How should I prepare for AI internship interviews?'),
        (SELECT id FROM users WHERE email = 'meera.iyer@student.example.com'),
        'I found it useful to practice explaining feature engineering decisions out loud.'
    ),
    (
        (SELECT post_id FROM forum_posts WHERE title = 'Portfolio tips for students interested in AI'),
        (SELECT id FROM users WHERE email = 'aarav.sharma@student.example.com'),
        'Would a deployment link help, or is a GitHub repository enough?'
    ),
    (
        (SELECT post_id FROM forum_posts WHERE title = 'Portfolio tips for students interested in AI'),
        (SELECT id FROM users WHERE email = 'nisha.kapoor@alumni.example.com'),
        'A deployment link helps when it is stable, but a clean README and reproducible results matter more.'
    ),
    (
        (SELECT post_id FROM forum_posts WHERE title = 'Best practices for API project structure'),
        (SELECT id FROM users WHERE email = 'vikram.rao@alumni.example.com'),
        'Keep business logic outside route handlers and add validation near the request boundary.'
    ),
    (
        (SELECT post_id FROM forum_posts WHERE title = 'Best practices for API project structure'),
        (SELECT id FROM users WHERE email = 'rohan.mehta@student.example.com'),
        'Separating services helped me test my project without starting the whole server.'
    ),
    (
        (SELECT post_id FROM forum_posts WHERE title = 'What I look for in junior web developer resumes'),
        (SELECT id FROM users WHERE email = 'meera.iyer@student.example.com'),
        'Should resume projects include screenshots or only technical descriptions?'
    ),
    (
        (SELECT post_id FROM forum_posts WHERE title = 'What I look for in junior web developer resumes'),
        (SELECT id FROM users WHERE email = 'vikram.rao@alumni.example.com'),
        'Screenshots are useful when paired with specific outcomes, technical decisions, and links.'
    ),
    (
        (SELECT post_id FROM forum_posts WHERE title = 'Starting point for cybersecurity learning'),
        (SELECT id FROM users WHERE email = 'sara.thomas@alumni.example.com'),
        'Start with networking and web basics, then learn common vulnerabilities through practical labs.'
    ),
    (
        (SELECT post_id FROM forum_posts WHERE title = 'Starting point for cybersecurity learning'),
        (SELECT id FROM users WHERE email = 'aarav.sharma@student.example.com'),
        'This helps. I was trying to jump directly into cloud security without enough web fundamentals.'
    );
