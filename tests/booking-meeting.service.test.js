const test = require('node:test');
const assert = require('node:assert/strict');

const bookingModel = require('../backend/models/booking.model');
const bookingService = require('../backend/services/booking.service');

const baseBooking = {
    booking_id: 7,
    student_id: 10,
    student_full_name: 'Demo Student',
    student_email: 'student@example.com',
    mentor_id: 20,
    mentor_full_name: 'Demo Mentor',
    mentor_email: 'mentor@example.com',
    topic: 'Career planning',
    preferred_date: '2030-01-10',
    preferred_time: '10:00',
    duration_minutes: 60,
    session_mode: 'Online',
    status: 'Pending',
    message: 'Please help me plan.',
    created_at: '2029-12-01T10:00:00.000Z'
};

const validMeeting = {
    meetingMode: 'Google Meet',
    meetingLink: 'https://meet.google.com/demo-room',
    meetingLocation: '',
    mentorContact: 'mentor@example.com',
    mentorMessage: 'Please join five minutes early.',
    meetingNotes: 'Review the student portfolio first.'
};

test('meeting validation requires a URL for online modes', () => {
    assert.throws(
        () => bookingService.validateMeetingDetails({ ...validMeeting, meetingLink: '' }),
        /meetingLink is required/
    );
    assert.throws(
        () => bookingService.validateMeetingDetails({ ...validMeeting, meetingLink: 'javascript:alert(1)' }),
        /valid http or https URL/
    );
});

test('meeting validation requires a location for in-person sessions', () => {
    assert.throws(
        () => bookingService.validateMeetingDetails({ ...validMeeting, meetingMode: 'In Person', meetingLink: '', meetingLocation: '' }),
        /meetingLocation is required/
    );
});

test('meeting validation rejects invalid contacts and HTML', () => {
    assert.throws(
        () => bookingService.validateMeetingDetails({ ...validMeeting, mentorContact: 'not a contact' }),
        /mentorContact/
    );
    assert.throws(
        () => bookingService.validateMeetingDetails({ ...validMeeting, mentorMessage: '<script>alert(1)</script>' }),
        /must not contain HTML/
    );
});

test('students cannot confirm sessions', async () => {
    await assert.rejects(
        bookingService.confirmBooking({ userId: 10, role: 'Student' }, 7, validMeeting),
        error => error.statusCode === 403
    );
});

test('a mentor cannot confirm another mentor booking', { concurrency: false }, async () => {
    const originalTransaction = bookingModel.withTransaction;
    const originalFind = bookingModel.findBookingDetailsById;
    bookingModel.withTransaction = work => work({});
    bookingModel.findBookingDetailsById = async () => ({ ...baseBooking });
    try {
        await assert.rejects(
            bookingService.confirmBooking({ userId: 99, role: 'Mentor' }, 7, validMeeting),
            error => error.statusCode === 403
        );
    } finally {
        bookingModel.withTransaction = originalTransaction;
        bookingModel.findBookingDetailsById = originalFind;
    }
});

test('confirmation stores meeting details and accepts atomically', { concurrency: false }, async () => {
    const originals = {
        transaction: bookingModel.withTransaction,
        find: bookingModel.findBookingDetailsById,
        save: bookingModel.saveMeetingDetails
    };
    let saved;
    bookingModel.withTransaction = work => work({});
    bookingModel.findBookingDetailsById = async () => ({ ...baseBooking });
    bookingModel.saveMeetingDetails = async (client, payload) => {
        saved = payload;
        return {
            ...baseBooking,
            status: 'Accepted',
            meeting_mode: payload.meetingMode,
            meeting_link: payload.meetingLink,
            mentor_contact: payload.mentorContact,
            mentor_message: payload.mentorMessage,
            meeting_notes: payload.meetingNotes,
            meeting_last_updated: '2030-01-01T00:00:00.000Z'
        };
    };
    try {
        const result = await bookingService.confirmBooking({ userId: 20, role: 'Mentor' }, 7, validMeeting);
        assert.equal(saved.acceptBooking, true);
        assert.equal(result.status, 'Accepted');
        assert.equal(result.meeting.private_notes, validMeeting.meetingNotes);
    } finally {
        bookingModel.withTransaction = originals.transaction;
        bookingModel.findBookingDetailsById = originals.find;
        bookingModel.saveMeetingDetails = originals.save;
    }
});

test('student booking responses never expose private mentor notes', { concurrency: false }, async () => {
    const originalFind = bookingModel.findBookingDetailsById;
    bookingModel.findBookingDetailsById = async () => ({
        ...baseBooking,
        status: 'Accepted',
        meeting_mode: 'Zoom',
        meeting_link: 'https://zoom.us/j/123',
        meeting_notes: 'Private preparation note'
    });
    try {
        const result = await bookingService.getBookingById({ userId: 10, role: 'Student' }, 7);
        assert.equal(Object.hasOwn(result.meeting, 'private_notes'), false);
    } finally {
        bookingModel.findBookingDetailsById = originalFind;
    }
});

test('completion is rejected until the calculated session end', { concurrency: false }, async () => {
    const originalTransaction = bookingModel.withTransaction;
    const originalFind = bookingModel.findBookingDetailsById;
    bookingModel.withTransaction = work => work({});
    bookingModel.findBookingDetailsById = async () => ({ ...baseBooking, status: 'Accepted' });
    try {
        await assert.rejects(
            bookingService.completeBooking({ userId: 20, role: 'Mentor' }, 7, new Date('2030-01-10T10:30:00')),
            error => error.statusCode === 409 && /after the scheduled session ends/.test(error.message)
        );
    } finally {
        bookingModel.withTransaction = originalTransaction;
        bookingModel.findBookingDetailsById = originalFind;
    }
});
