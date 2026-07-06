const express = require('express');
const bookingController = require('../controllers/booking.controller');
const { requireLogin } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/', requireLogin, bookingController.createBooking);
router.get('/my', requireLogin, bookingController.getMyBookings);
router.get('/mentor', requireLogin, bookingController.getMentorBookings);
router.get('/student', requireLogin, bookingController.getStudentBookings);
router.patch('/:id/confirm', requireLogin, bookingController.confirmBooking);
router.patch('/:id/meeting', requireLogin, bookingController.updateMeetingDetails);
router.patch('/:id/complete', requireLogin, bookingController.completeBooking);
router.patch('/:id/status', requireLogin, bookingController.updateBookingStatus);
router.patch('/:id/cancel', requireLogin, bookingController.cancelBooking);
router.get('/:id', requireLogin, bookingController.getBookingById);

module.exports = router;
