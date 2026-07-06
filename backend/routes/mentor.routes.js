const express = require('express');
const mentorController = require('../controllers/mentor.controller');
const { requireLogin, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', mentorController.getMentors);
router.get('/profile', requireLogin, requireRole('Mentor'), mentorController.getOwnProfile);
router.get('/:id', mentorController.getMentorById);
router.post('/profile', requireLogin, requireRole('Mentor', 'Admin'), mentorController.createProfile);
router.put('/profile', requireLogin, requireRole('Mentor', 'Admin'), mentorController.updateProfile);
router.delete('/profile', requireLogin, requireRole('Mentor', 'Admin'), mentorController.deleteProfile);

module.exports = router;
