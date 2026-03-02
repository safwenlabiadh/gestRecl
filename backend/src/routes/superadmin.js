const express = require('express');
const router = express.Router();

const ctrl = require('../controllers/superadmin.controller');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

router.get('/users', requireAuth, requireRole('superadmin'), ctrl.listUsers);

// user -> admin
router.patch('/users/:id/promote', requireAuth, requireRole('superadmin'), ctrl.promoteToAdmin);

// admin -> user
router.patch('/users/:id/demote', requireAuth, requireRole('superadmin'), ctrl.demoteToUser);

// optional: region availability list (for UI)
router.get('/regions/status', requireAuth, requireRole('superadmin'), ctrl.regionsStatus);

module.exports = router;
