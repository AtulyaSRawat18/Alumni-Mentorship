const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const { requireLogin, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/student', requireLogin, requireRole('Student'), dashboardController.getStudentDashboard);
router.get('/mentor', requireLogin, requireRole('Mentor'), dashboardController.getMentorDashboard);

module.exports = router;
