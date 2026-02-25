const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function hydrateUser(decoded) {
  // If token already contains cin, keep it
  if (decoded && decoded.cin) return decoded;

  // Backward compatibility: old token had only id/email/role
  const id = decoded?.id;
  if (!id) return decoded;

  const u = await User.findById(id).select('cin role email').lean();
  if (!u) return decoded;

  return {
    ...decoded,
    cin: u.cin,
    role: u.role ?? decoded.role,
    email: u.email ?? decoded.email,
  };
}

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';//par definition header permet de faire passer le token d'authentification
    const [type, token] = header.split(' ');

    if (type !== 'Bearer' || !token) {//Bearer est un type d'authentification qui utilise des jetons d'accès (tokens) pour sécuriser les requêtes. Si le type n'est pas Bearer ou si le token est manquant, la requête est rejetée avec une réponse 401 Unauthorized.
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await hydrateUser(decoded); // ✅ adds cin for old tokens
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Optional auth: do not block guests (used for POST /api/claims)
async function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const [type, token] = header.split(' ');

    if (type !== 'Bearer' || !token) return next();

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await hydrateUser(decoded);
    return next();
  } catch {
    // ignore bad token and continue as guest
    return next();
  }
}

module.exports = { requireAuth, optionalAuth };
