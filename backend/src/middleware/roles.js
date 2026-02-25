const User = require('../models/User');

function requireRole(...allowed) {
  return async (req, res, next) => {
    try {
      if (!req.user?.id) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      // ✅ Always refresh role from DB (prevents stale token role)
      const u = await User.findById(req.user.id).select('role').lean();
      if (!u) return res.status(401).json({ error: 'Unauthorized' });

      req.user.role = u.role;

      if (!allowed.includes(u.role)) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      return next();
    } catch (err) {
      console.error('[requireRole]', err);
      return res.status(500).json({ error: 'Server error.' });
    }
  };
}

module.exports = { requireRole };
