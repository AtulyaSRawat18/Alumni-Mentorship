const { pool } = require('../config/db');

const BOOKING_DETAILS_SELECT = `
    SELECT
        b.id AS booking_id,
        b.student_id,
        student.full_name AS student_full_name,
        student.email AS student_email,
        b.mentor_id,
        mentor.full_name AS mentor_full_name,
        mentor.email AS mentor_email,
        mp.id AS mentor_profile_id,
        mp.profile_photo_url AS mentor_profile_photo_url,
        mp.headline AS mentor_headline,
        mp.professional_summary AS mentor_professional_summary,
        mp.company AS mentor_company,
        mp.current_role AS mentor_current_role,
        mp.industry AS mentor_industry,
        mp.location AS mentor_location,
        mp.mentorship_topics AS mentor_mentorship_topics,
        b.topic,
        to_char(b.preferred_date, 'YYYY-MM-DD') AS preferred_date,
        to_char(b.preferred_time, 'HH24:MI') AS preferred_time,
        b.duration_minutes,
        b.session_mode,
        b.status,
        b.message,
        b.created_at
    FROM bookings b
    INNER JOIN users student ON student.id = b.student_id
    INNER JOIN users mentor ON mentor.id = b.mentor_id
    LEFT JOIN mentor_profiles mp ON mp.user_id = b.mentor_id
`;

async function findMentorWithProfile(mentorId) {
    const result = await pool.query(
        `SELECT
            u.id,
            u.role,
            mp.id AS profile_id,
            mp.accepting_bookings
         FROM users u
         LEFT JOIN mentor_profiles mp ON mp.user_id = u.id
         WHERE u.id = $1
           AND u.role = 'Mentor'`,
        [mentorId]
    );

    return result.rows[0] || null;
}

async function findDuplicatePendingBooking({ studentId, mentorId, topic, preferredDate }) {
    const result = await pool.query(
        `SELECT id
         FROM bookings
         WHERE student_id = $1
           AND mentor_id = $2
           AND lower(topic) = lower($3)
           AND preferred_date = $4
           AND status = 'Pending'
         LIMIT 1`,
        [studentId, mentorId, topic, preferredDate]
    );

    return result.rows[0] || null;
}

async function createBooking(booking) {
    const result = await pool.query(
        `INSERT INTO bookings (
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
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Pending')
         RETURNING id`,
        [
            booking.studentId,
            booking.mentorId,
            booking.topic,
            booking.preferredDate,
            booking.preferredTime,
            booking.durationMinutes,
            booking.sessionMode,
            booking.message
        ]
    );

    return findBookingDetailsById(result.rows[0].id);
}

async function findBookingsByStudentId(studentId) {
    const result = await pool.query(
        `${BOOKING_DETAILS_SELECT}
         WHERE b.student_id = $1
         ORDER BY b.created_at DESC`,
        [studentId]
    );

    return result.rows;
}

async function findBookingsByMentorId(mentorId) {
    const result = await pool.query(
        `${BOOKING_DETAILS_SELECT}
         WHERE b.mentor_id = $1
         ORDER BY b.preferred_date ASC, b.preferred_time ASC, b.created_at ASC`,
        [mentorId]
    );

    return result.rows;
}

async function updateBookingStatus({ bookingId, ownerId, ownerType, status, expectedStatus }) {
    const ownerColumns = { mentor: 'mentor_id', student: 'student_id' };
    const ownerColumn = ownerColumns[ownerType];

    if (!ownerColumn) {
        throw new Error('Unsupported booking owner type');
    }
    const result = await pool.query(
        `UPDATE bookings
         SET status = $1
         WHERE id = $2
           AND ${ownerColumn} = $3
           AND status = $4
         RETURNING id`,
        [status, bookingId, ownerId, expectedStatus]
    );

    if (!result.rows[0]) {
        return null;
    }

    return findBookingDetailsById(result.rows[0].id);
}

async function findBookingDetailsById(bookingId) {
    const result = await pool.query(
        `${BOOKING_DETAILS_SELECT}
         WHERE b.id = $1`,
        [bookingId]
    );

    return result.rows[0] || null;
}

async function getStudentBookingStats(studentId) {
    const result = await pool.query(
        `SELECT
            COUNT(*)::INTEGER AS total_bookings,
            COUNT(*) FILTER (WHERE status = 'Completed')::INTEGER AS completed_sessions,
            COUNT(*) FILTER (WHERE status = 'Pending')::INTEGER AS pending_requests
         FROM bookings
         WHERE student_id = $1`,
        [studentId]
    );
    return result.rows[0];
}

async function getMentorBookingStats(mentorId) {
    const result = await pool.query(
        `SELECT
            COUNT(DISTINCT student_id) FILTER (WHERE status = 'Completed')::INTEGER AS total_students_mentored,
            COUNT(*) FILTER (WHERE status = 'Pending')::INTEGER AS pending_requests,
            COUNT(*) FILTER (WHERE status = 'Accepted')::INTEGER AS accepted_bookings,
            COUNT(*) FILTER (WHERE status = 'Completed')::INTEGER AS completed_sessions
         FROM bookings
         WHERE mentor_id = $1`,
        [mentorId]
    );
    return result.rows[0];
}

module.exports = {
    findMentorWithProfile,
    findDuplicatePendingBooking,
    createBooking,
    findBookingsByStudentId,
    findBookingsByMentorId,
    updateBookingStatus,
    findBookingDetailsById,
    getStudentBookingStats,
    getMentorBookingStats
};
