const express = require('express');
const router = express.Router();

const ctrl = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth');

router.post('/register', ctrl.register);
router.post('/login', ctrl.login);

// ✅ verification
router.post('/verify', ctrl.verifyEmail);
router.post('/resend-code', ctrl.resendCode);

// optional
router.get('/me', requireAuth, ctrl.me);// ✅ get current user (for frontend)
router.put('/me', requireAuth, ctrl.updateMe);
router.put('/change-password', requireAuth, ctrl.changePassword);
module.exports = router;
