// src/controllers/superadmin.controller.js
const mongoose = require('mongoose');
const User = require('../models/User');
const { TN_GOVERNORATES, toCanonicalGovernorate } = require('../constants/regions');

function normalizeRegion(s) {
  const raw = String(s || '').trim();
  if (!raw) return '';
  return toCanonicalGovernorate(raw) || raw;
}

function escapeRegex(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function adminScopeOf(user) {
  if (user.role !== 'admin') return null;
  const arr = Array.isArray(user.adminRegions) ? user.adminRegions : [];
  return arr.length ? 'regional' : 'global';
}

function safeUser(user) {
  return {
    _id: user._id,
    fullName: user.fullName,
    cin: user.cin,
    email: user.email,
    phone: user.phone,
    birthday: user.birthday,

    region: user.region || null,
    address: user.address,

    role: user.role,
    adminRegions: Array.isArray(user.adminRegions) ? user.adminRegions : [],

    adminScope: adminScopeOf(user),

    isVerified: user.isVerified === true,
    verifiedAt: user.verifiedAt ?? null,
    createdAt: user.createdAt ?? null,
    updatedAt: user.updatedAt ?? null,
  };
}

async function findOtherGlobalAdmin(excludeId) {
  return User.findOne({
    role: 'admin',
    _id: { $ne: excludeId },
    $or: [
      { adminRegions: { $size: 0 } }, // global admin
      { adminRegions: { $exists: false } }, // safety for old docs
    ],
  })
    .select('fullName cin adminRegions')
    .lean();
}

// GET /api/superadmin/users?q=...
exports.listUsers = async (req, res) => {
  try {
    const qRaw = String(req.query.q ?? '').trim();
    const q = qRaw.length > 100 ? qRaw.slice(0, 100) : qRaw;

    let filter = {};
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter = { $or: [{ cin: rx }, { fullName: rx }] };
    }

    const users = await User.find(filter)
      .select(
        'fullName cin email phone birthday region address role adminRegions isVerified verifiedAt createdAt updatedAt'
      )
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    return res.json(users.map(safeUser));
  } catch (err) {
    console.error('[listUsers]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * PATCH /api/superadmin/users/:id/promote
 *
 * payload:
 *  { scope: "global" }
 *  { scope: "regional", adminRegions: ["Tunis"] }
 */
exports.promoteToAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id.' });
    }

    const u = await User.findById(id);
    if (!u) return res.status(404).json({ error: 'User not found.' });

    if (u.role === 'superadmin') {
      return res.status(400).json({ error: 'Cannot modify a superadmin.' });
    }

    // ✅ HARD RULE: unverified users cannot be promoted
    if (u.isVerified !== true) {
      return res.status(400).json({ error: 'User must be verified before promotion.' });
    }

    const scope = String(req.body?.scope ?? '').toLowerCase().trim();

    // ✅ GLOBAL ADMIN: ONLY ONE ALLOWED
    if (scope === 'global') {
      const existing = await findOtherGlobalAdmin(u._id);
      if (existing) {
        return res.status(409).json({
          error: `Global admin already exists (${existing.fullName} - ${existing.cin}).`,
          code: 'GLOBAL_ADMIN_EXISTS',
          takenBy: {
            fullName: existing.fullName,
            cin: existing.cin,
          },
        });
      }

      u.role = 'admin';
      u.adminRegions = []; // global => empty
      await u.save();
      return res.json({ user: safeUser(u) });
    }

    // ✅ REGIONAL ADMIN (default if scope not provided)
    const regionInput =
      req.body?.adminRegion ??
      (Array.isArray(req.body?.adminRegions) ? req.body.adminRegions[0] : req.body?.adminRegions);

    if (Array.isArray(req.body?.adminRegions) && req.body.adminRegions.length > 1) {
      return res.status(400).json({ error: 'Only one region is allowed for a regional admin.' });
    }

    const region = normalizeRegion(regionInput);
    if (!region) return res.status(400).json({ error: 'adminRegion is required for regional admin.' });
    if (!TN_GOVERNORATES.includes(region)) {
      return res.status(400).json({ error: 'adminRegion is invalid.' });
    }

    // region must be unique among regional admins
    const takenBy = await User.findOne({
      role: 'admin',
      adminRegions: region,
      _id: { $ne: u._id },
    })
      .select('fullName cin adminRegions')
      .lean();

    if (takenBy) {
      return res.status(409).json({
        error: `Region "${region}" is unavailable (already taken).`,
        code: 'REGION_TAKEN',
        region,
        takenBy: {
          _id: takenBy._id,
          fullName: takenBy.fullName,
          cin: takenBy.cin,
          adminRegions: takenBy.adminRegions || [],
        },
      });
    }

    u.role = 'admin';
    u.adminRegions = [region];

    try {
      await u.save();
    } catch (e) {
      if (e && e.code === 11000) {
        return res.status(409).json({
          error: `Region "${region}" is unavailable (already taken).`,
          code: 'REGION_TAKEN',
          region,
        });
      }
      throw e;
    }

    return res.json({ user: safeUser(u) });
  } catch (err) {
    console.error('[promoteToAdmin]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};

// PATCH /api/superadmin/users/:id/demote
exports.demoteToUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id.' });
    }

    const u = await User.findById(id);
    if (!u) return res.status(404).json({ error: 'User not found.' });

    if (u.role === 'superadmin') {
      return res.status(400).json({ error: 'Cannot modify a superadmin.' });
    }

    if (u.role === 'admin') {
      u.role = 'user';
      u.adminRegions = [];
      await u.save();
    }

    return res.json({ user: safeUser(u) });
  } catch (err) {
    console.error('[demoteToUser]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};

// GET /api/superadmin/regions/status
exports.regionsStatus = async (req, res) => {
  try {
    const admins = await User.find({ role: 'admin', 'adminRegions.0': { $exists: true } })
      .select('fullName cin adminRegions')
      .lean();

    const taken = new Map();
    for (const a of admins) {
      const r = Array.isArray(a.adminRegions) ? a.adminRegions[0] : null;
      if (r) taken.set(r, { _id: a._id, fullName: a.fullName, cin: a.cin });
    }

    return res.json(
      TN_GOVERNORATES.map((r) => ({
        region: r,
        available: !taken.has(r),
        takenBy: taken.get(r) || null,
      }))
    );
  } catch (err) {
    console.error('[regionsStatus]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};