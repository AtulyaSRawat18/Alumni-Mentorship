const bookingService = require('../services/booking.service');

async function createBooking(req, res, next) {
    try {
        const booking = await bookingService.createBooking(req.session, req.body);

        return res.status(201).json({
            success: true,
            message: 'Booking request created successfully.',
            booking
        });
    } catch (error) {
        return next(error);
    }
}

async function getMyBookings(req, res, next) {
    try {
        const bookings = await bookingService.getMyBookings(req.session);

        return res.status(200).json({
            success: true,
            message: 'Bookings fetched successfully.',
            bookings
        });
    } catch (error) {
        return next(error);
    }
}

async function getBookingById(req, res, next) {
    try {
        const booking = await bookingService.getBookingById(req.session, req.params.id);

        return res.status(200).json({
            success: true,
            message: 'Booking details fetched successfully.',
            booking
        });
    } catch (error) {
        return next(error);
    }
}

async function getMentorBookings(req, res, next) {
    try {
        const bookings = await bookingService.getMentorBookings(req.session);

        return res.status(200).json({
            success: true,
            message: 'Mentor bookings fetched successfully.',
            bookings
        });
    } catch (error) {
        return next(error);
    }
}

async function getStudentBookings(req, res, next) {
    try {
        const bookings = await bookingService.getStudentBookings(req.session);

        return res.status(200).json({
            success: true,
            message: 'Student bookings fetched successfully.',
            bookings
        });
    } catch (error) {
        return next(error);
    }
}

async function updateBookingStatus(req, res, next) {
    try {
        const booking = await bookingService.updateBookingStatus(
            req.session,
            req.params.id,
            req.body.status
        );

        return res.status(200).json({
            success: true,
            message: `Booking ${booking.status.toLowerCase()} successfully.`,
            booking
        });
    } catch (error) {
        return next(error);
    }
}

async function cancelBooking(req, res, next) {
    try {
        const booking = await bookingService.cancelBooking(req.session, req.params.id);

        return res.status(200).json({
            success: true,
            message: 'Booking cancelled successfully.',
            booking
        });
    } catch (error) {
        return next(error);
    }
}

async function confirmBooking(req, res, next) {
    try {
        const booking = await bookingService.confirmBooking(req.session, req.params.id, req.body);
        return res.status(200).json({
            success: true,
            message: 'Mentorship session confirmed successfully.',
            booking
        });
    } catch (error) {
        return next(error);
    }
}

async function updateMeetingDetails(req, res, next) {
    try {
        const booking = await bookingService.updateMeetingDetails(req.session, req.params.id, req.body);
        return res.status(200).json({
            success: true,
            message: 'Meeting details updated successfully.',
            booking
        });
    } catch (error) {
        return next(error);
    }
}

async function completeBooking(req, res, next) {
    try {
        const booking = await bookingService.completeBooking(req.session, req.params.id);
        return res.status(200).json({
            success: true,
            message: 'Mentorship session completed successfully.',
            booking
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = {
    createBooking,
    getMyBookings,
    getBookingById,
    getMentorBookings,
    getStudentBookings,
    updateBookingStatus,
    cancelBooking,
    confirmBooking,
    updateMeetingDetails,
    completeBooking
};
