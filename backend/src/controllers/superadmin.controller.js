const mongoose = require('mongoose');
const User = require('../models/User');

function escapeRegex(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function safeUser(user) {
  return {
    _id: user._id,
    fullName: user.fullName,
    cin: user.cin,
    email: user.email,
    phone: user.phone,
    birthday: user.birthday,
    address: user.address,
    role: user.role,
    isVerified: user.isVerified === true,
    verifiedAt: user.verifiedAt ?? null,
    createdAt: user.createdAt ?? null,
    updatedAt: user.updatedAt ?? null,
  };
}

// GET /api/superadmin/users?q=...
exports.listUsers = async (req, res) => {
  try {
    const qRaw = String(req.query.q ?? '').trim();
    const q = qRaw.length > 100 ? qRaw.slice(0, 100) : qRaw;

    let filter = {};
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter = {
        $or: [{ cin: rx }, { fullName: rx }],
      };
    }

    const users = await User.find(filter)
      .select('fullName cin email phone birthday address role isVerified verifiedAt createdAt updatedAt')
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    return res.json(users.map(safeUser));
  } catch (err) {
    console.error('[listUsers]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};

// PATCH /api/superadmin/users/:id/promote  (user -> admin)
exports.promoteToAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id.' });
    }

    const u = await User.findById(id);
    if (!u) return res.status(404).json({ error: 'User not found.' });

    // ❌ never modify superadmin accounts
    if (u.role === 'superadmin') {
      return res.status(400).json({ error: 'Cannot modify a superadmin.' });
    }

    // Only user -> admin
    if (u.role === 'user') {
      u.role = 'admin';
      await u.save();
    }

    return res.json({ user: safeUser(u) });
  } catch (err) {
    console.error('[promoteToAdmin]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};

// PATCH /api/superadmin/users/:id/demote  (admin -> user)
exports.demoteToUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id.' });
    }

    const u = await User.findById(id);
    if (!u) return res.status(404).json({ error: 'User not found.' });

    // ❌ never modify superadmin accounts
    if (u.role === 'superadmin') {
      return res.status(400).json({ error: 'Cannot modify a superadmin.' });
    }

    // Only admin -> user
    if (u.role === 'admin') {
      u.role = 'user';
      await u.save();
    }

    return res.json({ user: safeUser(u) });
  } catch (err) {
    console.error('[demoteToUser]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};
