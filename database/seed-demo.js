require('dotenv').config({ quiet: true });

const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Demo@2026';

const students = [
    ['Aditi Verma', 'aditi.verma@demo.nalum.local'],
    ['Kabir Malhotra', 'kabir.malhotra@demo.nalum.local'],
    ['Ishita Nair', 'ishita.nair@demo.nalum.local'],
    ['Arjun Bhat', 'arjun.bhat@demo.nalum.local'],
    ['Diya Kulkarni', 'diya.kulkarni@demo.nalum.local'],
    ['Neil Dsouza', 'neil.dsouza@demo.nalum.local'],
    ['Saanvi Gupta', 'saanvi.gupta@demo.nalum.local'],
    ['Vivaan Joshi', 'vivaan.joshi@demo.nalum.local'],
    ['Ananya Bose', 'ananya.bose@demo.nalum.local'],
    ['Reyansh Patel', 'reyansh.patel@demo.nalum.local']
];

const mentors = [
    {
        name: 'Dr. Maya Menon', email: 'maya.menon@demo.nalum.local', headline: 'Principal AI Scientist · Responsible ML',
        summary: 'Builds production machine-learning systems and mentors students on research, portfolio design, model evaluation, and responsible AI careers.',
        company: 'Nexa Analytics', role: 'Principal AI Scientist', industry: 'Artificial Intelligence', location: 'Bengaluru, India', years: 12,
        university: 'IIT Madras', degree: 'PhD, Computer Science', graduation: 2014,
        topics: 'AI career roadmaps, ML portfolio reviews, research planning, interview preparation, responsible AI', duration: 45, mode: 'Online', max: 6,
        skills: ['Python', 'Machine Learning', 'Deep Learning', 'MLOps', 'Responsible AI'], slots: [['Saturday', '10:00', '12:00'], ['Wednesday', '18:30', '20:00']]
    },
    {
        name: 'Raghav Sethi', email: 'raghav.sethi@demo.nalum.local', headline: 'Staff Software Engineer · Distributed Systems',
        summary: 'Leads platform architecture for high-scale services and guides engineers through backend design, system design interviews, and technical leadership.',
        company: 'CloudOrbit', role: 'Staff Software Engineer', industry: 'Cloud Computing', location: 'Hyderabad, India', years: 11,
        university: 'BITS Pilani', degree: 'BE, Computer Science', graduation: 2015,
        topics: 'Backend architecture, system design, open source, engineering growth, coding interviews', duration: 60, mode: 'Online', max: 5,
        skills: ['Node.js', 'Go', 'PostgreSQL', 'Kubernetes', 'System Design'], slots: [['Tuesday', '19:00', '21:00'], ['Sunday', '11:00', '13:00']]
    },
    {
        name: 'Zoya Khan', email: 'zoya.khan@demo.nalum.local', headline: 'Product Design Lead · Accessible Experiences',
        summary: 'Designs inclusive digital products and helps early-career designers strengthen portfolios, case studies, research practice, and stakeholder communication.',
        company: 'Canvas Labs', role: 'Product Design Lead', industry: 'Product Design', location: 'Mumbai, India', years: 9,
        university: 'NID Ahmedabad', degree: 'MDes, Interaction Design', graduation: 2017,
        topics: 'UX portfolios, case-study storytelling, user research, accessibility, design interviews', duration: 45, mode: 'Hybrid', max: 7,
        skills: ['Figma', 'UX Research', 'Accessibility', 'Design Systems', 'Prototyping'], slots: [['Friday', '17:30', '19:30'], ['Saturday', '14:00', '16:00']]
    },
    {
        name: 'Karan Oberoi', email: 'karan.oberoi@demo.nalum.local', headline: 'Director of Product · B2B SaaS',
        summary: 'Takes products from discovery to scale and coaches aspiring product managers on product sense, metrics, execution, and career transitions.',
        company: 'ScaleDesk', role: 'Director of Product', industry: 'SaaS', location: 'Gurugram, India', years: 14,
        university: 'IIM Bangalore', degree: 'MBA, Strategy and Product', graduation: 2013,
        topics: 'Product management careers, product cases, metrics, prioritization, PM interviews', duration: 30, mode: 'Online', max: 8,
        skills: ['Product Strategy', 'Analytics', 'Roadmapping', 'Experimentation', 'Leadership'], slots: [['Monday', '18:00', '20:00'], ['Thursday', '18:00', '20:00']]
    },
    {
        name: 'Sneha Reddy', email: 'sneha.reddy@demo.nalum.local', headline: 'Cybersecurity Architect · Cloud Security',
        summary: 'Secures cloud-native platforms and provides practical guidance on application security, certifications, threat modeling, and security career paths.',
        company: 'Aegis Secure', role: 'Cybersecurity Architect', industry: 'Cybersecurity', location: 'Pune, India', years: 10,
        university: 'IIIT Hyderabad', degree: 'MTech, Information Security', graduation: 2016,
        topics: 'Security roadmaps, AppSec projects, cloud security, certifications, security interviews', duration: 45, mode: 'Online', max: 5,
        skills: ['Application Security', 'AWS Security', 'Threat Modeling', 'DevSecOps', 'OWASP'], slots: [['Wednesday', '19:00', '21:00'], ['Saturday', '09:00', '11:00']]
    },
    {
        name: 'Aditya Chandra', email: 'aditya.chandra@demo.nalum.local', headline: 'Data Engineering Manager · Modern Data Platforms',
        summary: 'Builds analytics platforms and mentors students on SQL depth, data engineering projects, platform architecture, and career progression.',
        company: 'DataRiver', role: 'Data Engineering Manager', industry: 'Data Engineering', location: 'Chennai, India', years: 10,
        university: 'NIT Trichy', degree: 'BTech, Information Technology', graduation: 2016,
        topics: 'Data engineering roadmaps, SQL interviews, project reviews, data architecture, leadership', duration: 60, mode: 'Online', max: 6,
        skills: ['SQL', 'Python', 'Apache Spark', 'Airflow', 'Data Warehousing'], slots: [['Tuesday', '18:30', '20:30'], ['Sunday', '10:00', '12:00']]
    },
    {
        name: 'Mehak Arora', email: 'mehak.arora@demo.nalum.local', headline: 'People & Talent Partner · Technology Careers',
        summary: 'Partners with technology teams on hiring and career development, offering candid coaching on resumes, interviews, networking, and workplace growth.',
        company: 'BrightPath Technologies', role: 'Senior Talent Partner', industry: 'Human Resources', location: 'New Delhi, India', years: 8,
        university: 'Delhi University', degree: 'MA, Organizational Psychology', graduation: 2018,
        topics: 'Resume reviews, behavioral interviews, networking, salary conversations, first-job readiness', duration: 30, mode: 'Hybrid', max: 10,
        skills: ['Technical Recruiting', 'Career Coaching', 'Interviewing', 'Personal Branding', 'Communication'], slots: [['Thursday', '17:00', '19:00'], ['Saturday', '11:00', '13:00']]
    },
    {
        name: 'Siddharth Jain', email: 'siddharth.jain@demo.nalum.local', headline: 'Founder & CEO · Climate Technology',
        summary: 'Built and funded an early-stage climate startup and supports founders with validation, go-to-market thinking, fundraising preparation, and resilient leadership.',
        company: 'TerraLoop', role: 'Founder and CEO', industry: 'Climate Technology', location: 'Jaipur, India', years: 13,
        university: 'IIT Delhi', degree: 'BTech, Mechanical Engineering', graduation: 2012,
        topics: 'Startup validation, founder journeys, pitch reviews, fundraising, sustainable business models', duration: 45, mode: 'Online', max: 4,
        skills: ['Entrepreneurship', 'Fundraising', 'Go-to-Market', 'Climate Tech', 'Leadership'], slots: [['Friday', '18:00', '20:00'], ['Sunday', '16:00', '18:00']]
    },
    {
        name: 'Tara Krishnan', email: 'tara.krishnan@demo.nalum.local', headline: 'Mobile Engineering Lead · Consumer Apps',
        summary: 'Leads cross-platform mobile teams and helps developers improve app architecture, portfolios, code quality, release practices, and interview performance.',
        company: 'PocketWorks', role: 'Mobile Engineering Lead', industry: 'Mobile Technology', location: 'Kochi, India', years: 9,
        university: 'Anna University', degree: 'BE, Computer Science', graduation: 2017,
        topics: 'Mobile portfolios, app architecture, code reviews, engineering interviews, team leadership', duration: 45, mode: 'Online', max: 6,
        skills: ['React Native', 'Flutter', 'TypeScript', 'Mobile Architecture', 'CI/CD'], slots: [['Monday', '19:00', '21:00'], ['Saturday', '15:00', '17:00']]
    },
    {
        name: 'Farhan Ali', email: 'farhan.ali@demo.nalum.local', headline: 'Robotics Research Engineer · Autonomous Systems',
        summary: 'Develops perception and controls for autonomous robots and guides students on robotics foundations, research projects, graduate study, and technical interviews.',
        company: 'MotionForge Robotics', role: 'Senior Robotics Research Engineer', industry: 'Robotics', location: 'Bengaluru, India', years: 8,
        university: 'Carnegie Mellon University', degree: 'MS, Robotics', graduation: 2018,
        topics: 'Robotics roadmaps, research projects, graduate applications, ROS portfolios, interview preparation', duration: 60, mode: 'Hybrid', max: 5,
        skills: ['ROS', 'C++', 'Computer Vision', 'Control Systems', 'Python'], slots: [['Wednesday', '18:00', '20:00'], ['Sunday', '09:00', '11:00']]
    }
];

const requests = [
    ['AI portfolio and internship roadmap', 'I want feedback on two ML projects and a practical twelve-week plan for internship preparation.'],
    ['Backend system design foundations', 'Please help me turn my college API project into a stronger system-design portfolio piece.'],
    ['UX case study review', 'I need guidance on making my research decisions and accessibility work clearer in my portfolio.'],
    ['Transitioning into product management', 'I would value a realistic roadmap from software development into an associate product role.'],
    ['Application security learning plan', 'Please review my security lab plan and suggest projects that demonstrate practical AppSec skills.'],
    ['Data engineering project architecture', 'I am building an analytics pipeline and need advice on modeling, orchestration, and documentation.'],
    ['Resume and behavioral interview coaching', 'I would like a resume review and practice framing my project experience with measurable impact.'],
    ['Validating a climate-tech idea', 'I need help narrowing the customer problem and designing useful discovery interviews.'],
    ['Mobile application portfolio review', 'Please advise how to present architecture decisions, testing, and release work in my mobile portfolio.'],
    ['Robotics graduate study roadmap', 'I want to assess my preparation for robotics graduate programs and choose a focused capstone project.']
];

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost', port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'alumni_platform', user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || ''
});

async function upsertUser(client, name, email, hash, role) {
    const result = await client.query(
        `INSERT INTO users (full_name, email, password_hash, role) VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, password_hash = EXCLUDED.password_hash, role = EXCLUDED.role
         RETURNING id`, [name, email, hash, role]
    );
    return result.rows[0].id;
}

async function main() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const hash = await bcrypt.hash(DEMO_PASSWORD, 12);
        const studentIds = [];
        const mentorIds = [];

        for (const [name, email] of students) studentIds.push(await upsertUser(client, name, email, hash, 'Student'));
        for (const mentor of mentors) {
            const userId = await upsertUser(client, mentor.name, mentor.email, hash, 'Mentor');
            mentorIds.push(userId);
            const profile = await client.query(
                `INSERT INTO mentor_profiles (
                    user_id, domain, years_of_experience, bio, availability, profile_photo_url, headline,
                    professional_summary, company, "current_role", industry, location, university, degree,
                    graduation_year, mentorship_topics, preferred_session_duration, session_mode,
                    accepting_bookings, max_active_mentees, linkedin_url, github_url, portfolio_url
                 ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,TRUE,$19,$20,$21,$22)
                 ON CONFLICT (user_id) DO UPDATE SET
                    domain=EXCLUDED.domain, years_of_experience=EXCLUDED.years_of_experience, bio=EXCLUDED.bio,
                    availability=EXCLUDED.availability, profile_photo_url=EXCLUDED.profile_photo_url,
                    headline=EXCLUDED.headline, professional_summary=EXCLUDED.professional_summary,
                    company=EXCLUDED.company, "current_role"=EXCLUDED."current_role", industry=EXCLUDED.industry,
                    location=EXCLUDED.location, university=EXCLUDED.university, degree=EXCLUDED.degree,
                    graduation_year=EXCLUDED.graduation_year, mentorship_topics=EXCLUDED.mentorship_topics,
                    preferred_session_duration=EXCLUDED.preferred_session_duration, session_mode=EXCLUDED.session_mode,
                    accepting_bookings=TRUE, max_active_mentees=EXCLUDED.max_active_mentees,
                    linkedin_url=EXCLUDED.linkedin_url, github_url=EXCLUDED.github_url, portfolio_url=EXCLUDED.portfolio_url
                 RETURNING id`, [userId, mentor.industry, mentor.years, mentor.summary, mentor.topics,
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(mentor.name)}&background=1f6f5f&color=fff&size=256`,
                    mentor.headline, mentor.summary, mentor.company, mentor.role, mentor.industry, mentor.location,
                    mentor.university, mentor.degree, mentor.graduation, mentor.topics, mentor.duration, mentor.mode,
                    mentor.max, `https://www.linkedin.com/in/demo-${mentor.name.toLowerCase().replace(/[^a-z]+/g, '-')}`,
                    `https://github.com/demo-${mentor.name.toLowerCase().replace(/[^a-z]+/g, '-')}`,
                    `https://portfolio.example.com/${mentor.name.toLowerCase().replace(/[^a-z]+/g, '-')}`]
            );
            const profileId = profile.rows[0].id;
            await client.query('DELETE FROM mentor_skills WHERE mentor_profile_id = $1', [profileId]);
            await client.query('DELETE FROM mentor_availability WHERE mentor_profile_id = $1', [profileId]);
            for (const skill of mentor.skills) await client.query('INSERT INTO mentor_skills (mentor_profile_id, skill_name) VALUES ($1,$2)', [profileId, skill]);
            for (const slot of mentor.slots) await client.query('INSERT INTO mentor_availability (mentor_profile_id, day_of_week, start_time, end_time) VALUES ($1,$2,$3,$4)', [profileId, ...slot]);
        }

        for (let i = 0; i < students.length; i += 1) {
            await client.query(
                `INSERT INTO bookings (student_id, mentor_id, topic, preferred_date, preferred_time, duration_minutes, session_mode, message, status)
                 SELECT $1::int,$2::int,$3::varchar,CURRENT_DATE + ($4::int + 2),$5::time,$6::int,$7::varchar,$8::text,$9::varchar
                 WHERE NOT EXISTS (SELECT 1 FROM bookings WHERE student_id=$1::int AND mentor_id=$2::int AND topic=$3::varchar)`,
                [studentIds[i], mentorIds[i], requests[i][0], i, i % 2 ? '18:30' : '17:00', mentors[i].duration,
                    mentors[i].mode === 'Offline' ? 'Offline' : 'Online', requests[i][1], i < 3 ? 'Accepted' : 'Pending']
            );
            if (i < 3) {
                await client.query(
                    `UPDATE bookings
                     SET meeting_mode='Google Meet', meeting_link=$1, mentor_contact=$2,
                         mentor_message=$3, meeting_notes=$4, last_modified_by=$5
                     WHERE student_id=$6 AND mentor_id=$5 AND topic=$7 AND status='Accepted'`,
                    [`https://meet.google.com/nalum-demo-${i + 1}`, mentors[i].email,
                        'Your session is confirmed. Please join five minutes early with your questions ready.',
                        'Review the student request and prepare two actionable next steps.', mentorIds[i], studentIds[i], requests[i][0]]
                );
            }
        }

        await client.query('COMMIT');
        console.table(students.map((s, i) => ({ id: studentIds[i], role: 'Student', name: s[0], email: s[1] })));
        console.table(mentors.map((m, i) => ({ id: mentorIds[i], role: 'Mentor', name: m.name, email: m.email })));
        console.log(`Demo password for all accounts: ${DEMO_PASSWORD}`);
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

main().catch((error) => {
    console.error('Demo seed failed:', error.message);
    process.exitCode = 1;
});
