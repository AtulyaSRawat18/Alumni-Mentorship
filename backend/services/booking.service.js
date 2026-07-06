const bookingModel = require('../models/booking.model');
const createHttpError = require('../utils/http-error');

const VALID_DURATIONS = [30, 45, 60];
const VALID_SESSION_MODES = ['Online', 'Offline', 'Hybrid'];
const BOOKING_STATUSES = ['Pending', 'Accepted', 'Completed', 'Rejected', 'Cancelled'];
const MENTOR_STATUS_UPDATES = ['Accepted', 'Rejected', 'Completed'];

function normalizeString(value) {
    if (value === undefined || value === null) {
        return '';
    }

    return String(value).trim();
}

function parsePositiveInteger(value, fieldName) {
    const parsed = Number(value);

    if (!Number.isInteger(parsed) || parsed <= 0) {
        throw createHttpError(400, `${fieldName} must be a positive integer.`);
    }

    return parsed;
}

function validateDate(value) {
    const preferredDate = normalizeString(value);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
        throw createHttpError(400, 'preferredDate must use YYYY-MM-DD format.');
    }

    const [year, month, day] = preferredDate.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    if (
        Number.isNaN(date.getTime())
        || date.getFullYear() !== year
        || date.getMonth() !== month - 1
        || date.getDate() !== day
    ) {
        throw createHttpError(400, 'preferredDate must be a valid date.');
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (date < today) {
        throw createHttpError(400, 'preferredDate cannot be in the past.');
    }

    return preferredDate;
}

function validateTime(value) {
    const preferredTime = normalizeString(value);

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(preferredTime)) {
        throw createHttpError(400, 'preferredTime must use HH:MM 24-hour format.');
    }

    return preferredTime;
}

function validateBookingPayload(body) {
    const mentorId = parsePositiveInteger(body.mentorId, 'mentorId');
    const topic = normalizeString(body.topic);
    const message = normalizeString(body.message);
    const preferredDate = validateDate(body.preferredDate);
    const preferredTime = validateTime(body.preferredTime);
    const durationMinutes = parsePositiveInteger(body.durationMinutes, 'durationMinutes');
    const sessionMode = normalizeString(body.sessionMode);

    if (!topic || !message) {
        throw createHttpError(400, 'topic and message are required.');
    }

    if (!VALID_DURATIONS.includes(durationMinutes)) {
        throw createHttpError(400, 'durationMinutes must be 30, 45, or 60.');
    }

    if (!VALID_SESSION_MODES.includes(sessionMode)) {
        throw createHttpError(400, 'sessionMode must be Online, Offline, or Hybrid.');
    }

    return {
        mentorId,
        topic,
        message,
        preferredDate,
        preferredTime,
        durationMinutes,
        sessionMode
    };
}

function sanitizeBookingDetails(booking) {
    if (!booking) {
        return null;
    }

    return {
        booking_id: booking.booking_id,
        student: {
            id: booking.student_id,
            full_name: booking.student_full_name,
            email: booking.student_email
        },
        mentor: {
            id: booking.mentor_id,
            full_name: booking.mentor_full_name,
            email: booking.mentor_email,
            headline: booking.mentor_headline,
            company: booking.mentor_company,
            profile: booking.mentor_profile_id ? {
                id: booking.mentor_profile_id,
                profile_photo_url: booking.mentor_profile_photo_url,
                headline: booking.mentor_headline,
                professional_summary: booking.mentor_professional_summary,
                company: booking.mentor_company,
                current_role: booking.mentor_current_role,
                industry: booking.mentor_industry,
                location: booking.mentor_location,
                mentorship_topics: booking.mentor_mentorship_topics
            } : null
        },
        topic: booking.topic,
        preferred_date: booking.preferred_date,
        preferred_time: booking.preferred_time,
        duration_minutes: booking.duration_minutes,
        session_mode: booking.session_mode,
        status: booking.status,
        message: booking.message,
        created_at: booking.created_at
    };
}

function assertLoggedIn(session) {
    if (!session || !session.userId) {
        throw createHttpError(401, 'Login required.');
    }
}

function assertStudent(session) {
    assertLoggedIn(session);

    if (session.role !== 'Student') {
        throw createHttpError(403, 'Only students can create or view their booking requests.');
    }
}

function assertMentor(session) {
    assertLoggedIn(session);

    if (session.role !== 'Mentor') {
        throw createHttpError(403, 'Only mentors can manage received bookings.');
    }
}

function groupBookingsByStatus(bookings) {
    const grouped = Object.fromEntries(BOOKING_STATUSES.map((status) => [status, []]));

    for (const booking of bookings) {
        if (grouped[booking.status]) {
            grouped[booking.status].push(sanitizeBookingDetails(booking));
        }
    }

    return grouped;
}

async function requireBooking(bookingId) {
    const id = parsePositiveInteger(bookingId, 'booking id');
    const booking = await bookingModel.findBookingDetailsById(id);

    if (!booking) {
        throw createHttpError(404, 'Booking not found.');
    }

    return booking;
}

async function createBooking(session, body) {
    assertStudent(session);

    const payload = validateBookingPayload(body);
    const studentId = session.userId;

    if (studentId === payload.mentorId) {
        throw createHttpError(400, 'Students cannot book themselves.');
    }

    const mentor = await bookingModel.findMentorWithProfile(payload.mentorId);

    if (!mentor) {
        throw createHttpError(404, 'Mentor not found.');
    }

    if (!mentor.profile_id) {
        throw createHttpError(400, 'Mentor does not have an active mentor profile.');
    }

    if (!mentor.accepting_bookings) {
        throw createHttpError(409, 'Mentor is not currently accepting bookings.');
    }

    const duplicate = await bookingModel.findDuplicatePendingBooking({
        studentId,
        mentorId: payload.mentorId,
        topic: payload.topic,
        preferredDate: payload.preferredDate
    });

    if (duplicate) {
        throw createHttpError(
            409,
            'A pending booking already exists for this mentor, topic, and preferred date.'
        );
    }

    let booking;

    try {
        booking = await bookingModel.createBooking({
            studentId,
            mentorId: payload.mentorId,
            topic: payload.topic,
            preferredDate: payload.preferredDate,
            preferredTime: payload.preferredTime,
            durationMinutes: payload.durationMinutes,
            sessionMode: payload.sessionMode,
            message: payload.message
        });
    } catch (error) {
        // The partial unique index is the final guard against concurrent requests.
        if (error.code === '23505' && error.constraint === 'idx_bookings_unique_pending_request') {
            throw createHttpError(
                409,
                'A pending booking already exists for this mentor, topic, and preferred date.'
            );
        }

        throw error;
    }

    return sanitizeBookingDetails(booking);
}

async function getMyBookings(session) {
    assertStudent(session);

    const bookings = await bookingModel.findBookingsByStudentId(session.userId);
    return bookings.map(sanitizeBookingDetails);
}

async function getBookingById(session, bookingId) {
    assertLoggedIn(session);
    const booking = await requireBooking(bookingId);

    const isStudentOwner = session.role === 'Student' && booking.student_id === session.userId;
    const isMentorOwner = session.role === 'Mentor' && booking.mentor_id === session.userId;
    const isAdmin = session.role === 'Admin';

    if (!isStudentOwner && !isMentorOwner && !isAdmin) {
        throw createHttpError(403, 'You are not allowed to view this booking.');
    }

    return sanitizeBookingDetails(booking);
}

async function getMentorBookings(session) {
    assertMentor(session);
    const bookings = await bookingModel.findBookingsByMentorId(session.userId);
    return groupBookingsByStatus(bookings);
}

async function getStudentBookings(session) {
    assertStudent(session);
    const bookings = await bookingModel.findBookingsByStudentId(session.userId);
    return groupBookingsByStatus(bookings);
}

async function updateBookingStatus(session, bookingId, requestedStatus) {
    assertMentor(session);

    const status = normalizeString(requestedStatus);
    if (!MENTOR_STATUS_UPDATES.includes(status)) {
        throw createHttpError(400, 'status must be Accepted, Rejected, or Completed.');
    }

    const booking = await requireBooking(bookingId);
    if (booking.mentor_id !== session.userId) {
        throw createHttpError(403, 'You can only update bookings assigned to you.');
    }

    const expectedStatus = status === 'Completed' ? 'Accepted' : 'Pending';
    if (booking.status !== expectedStatus) {
        throw createHttpError(409, `Only ${expectedStatus} bookings can become ${status}.`);
    }

    const updated = await bookingModel.updateBookingStatus({
        bookingId: booking.booking_id,
        ownerId: session.userId,
        ownerType: 'mentor',
        status,
        expectedStatus
    });

    if (!updated) {
        throw createHttpError(409, 'Booking status changed before this request could be completed.');
    }

    return sanitizeBookingDetails(updated);
}

async function cancelBooking(session, bookingId) {
    assertStudent(session);

    const booking = await requireBooking(bookingId);
    if (booking.student_id !== session.userId) {
        throw createHttpError(403, 'You can only cancel your own bookings.');
    }

    if (booking.status !== 'Pending') {
        throw createHttpError(409, `A ${booking.status} booking cannot be cancelled.`);
    }

    const updated = await bookingModel.updateBookingStatus({
        bookingId: booking.booking_id,
        ownerId: session.userId,
        ownerType: 'student',
        status: 'Cancelled',
        expectedStatus: 'Pending'
    });

    if (!updated) {
        throw createHttpError(409, 'Booking status changed before this request could be completed.');
    }

    return sanitizeBookingDetails(updated);
}

function compareScheduledBookings(left, right) {
    return `${left.preferred_date} ${left.preferred_time}`.localeCompare(
        `${right.preferred_date} ${right.preferred_time}`
    );
}

function getLocalDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

async function getStudentDashboardData(session) {
    assertStudent(session);
    const [rows, statistics] = await Promise.all([
        bookingModel.findBookingsByStudentId(session.userId),
        bookingModel.getStudentBookingStats(session.userId)
    ]);
    const grouped = groupBookingsByStatus(rows);
    const today = getLocalDateString();

    return {
        upcoming_accepted: grouped.Accepted
            .filter((booking) => booking.preferred_date >= today)
            .sort(compareScheduledBookings),
        pending_requests: grouped.Pending,
        completed_sessions: grouped.Completed,
        recently_cancelled: grouped.Cancelled.slice(0, 5),
        statistics
    };
}

async function getMentorDashboardData(session) {
    assertMentor(session);
    const [rows, statistics] = await Promise.all([
        bookingModel.findBookingsByMentorId(session.userId),
        bookingModel.getMentorBookingStats(session.userId)
    ]);
    const grouped = groupBookingsByStatus(rows);
    const today = getLocalDateString();

    return {
        pending_requests: grouped.Pending,
        accepted_upcoming: grouped.Accepted
            .filter((booking) => booking.preferred_date >= today)
            .sort(compareScheduledBookings),
        completed_sessions: grouped.Completed,
        statistics
    };
}

module.exports = {
    createBooking,
    getMyBookings,
    getBookingById,
    getMentorBookings,
    getStudentBookings,
    updateBookingStatus,
    cancelBooking,
    getStudentDashboardData,
    getMentorDashboardData
};
