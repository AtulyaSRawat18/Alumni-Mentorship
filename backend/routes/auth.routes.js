const express = require('express');
const authController = require('../controllers/auth.controller');
const { requireLogin } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.post('/logout', authController.logout);
router.get('/me', requireLogin, authController.getCurrentUser);
router.patch('/me', requireLogin, authController.updateCurrentUser);

module.exports = router;
