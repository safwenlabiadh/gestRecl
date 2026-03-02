const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();
const ctrl = require('../controllers/claims.controller');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads', 'claims');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdir(UPLOAD_ROOT, { recursive: true }, (err) => cb(err, UPLOAD_ROOT));
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').slice(0, 10);
    const id = uuidv4();
    file.proofId = id;
    cb(null, `${id}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    files: 10,
    fileSize: 50 * 1024 * 1024, // 50MB per file
  },
});

// ✅ guest or logged-in can create
router.post('/', optionalAuth, ctrl.createClaim);

// ✅ upload proofs (logged-in only)
router.post('/:id/proofs', requireAuth, upload.array('files', 10), ctrl.addProofs);
router.get('/:id/proofs/:proofId', requireAuth, ctrl.getProof);

// ✅ NEW: public-safe all tickets (logged-in)
router.get('/all', requireAuth, ctrl.listPublicClaims);
router.get('/all/:id', requireAuth, ctrl.getPublicClaim);

// ✅ stream proof (logged-in only)
router.get('/:id/proofs/:proofId', requireAuth, ctrl.getProof);

// ✅ guest or logged-in can list/view their own claims
router.get('/', optionalAuth, ctrl.listClaims);
router.get('/:id', optionalAuth, ctrl.getClaim);

// optional (still restricted)
router.delete('/:id', requireAuth, ctrl.deleteClaim);
router.put('/:id/status', requireAuth, ctrl.updateStatus);

module.exports = router;
