const express = require('express');
const commentController = require('../controllers/comment.controller');
const { requireLogin, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();

router.patch('/:id', requireLogin, requireRole('Student', 'Mentor'), commentController.updateComment);
router.delete('/:id', requireLogin, requireRole('Student', 'Mentor'), commentController.deleteComment);

module.exports = router;
