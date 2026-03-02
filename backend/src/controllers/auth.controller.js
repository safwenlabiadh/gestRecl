// src/controllers/auth.controller.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendEmail } = require('../services/mail.service');
const { TN_GOVERNORATES, toCanonicalGovernorate } = require('../constants/regions');

function signToken(user) {
  const payload = {
    id: user._id.toString(),
    email: user.email,
    cin: user.cin,
    role: user.role,

    // useful for regional admin logic
    region: user.region || null,
    adminRegions: Array.isArray(user.adminRegions) ? user.adminRegions : [],
  };

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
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

    isVerified: user.isVerified === true,
    verifiedAt: user.verifiedAt ?? null,
  };
}

function normalizeEmail(email) {
  return String(email || '').toLowerCase().trim();
}

function normalizePhone(phone) {
  return String(phone || '').trim().replace(/\s+/g, '');
}

function isValidCIN(cin) {
  return /^[0-9]{8}$/.test(String(cin || '').trim());
}

function gen6() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function nowMs() {
  return Date.now();
}

function envNum(name, def) {
  const v = Number(process.env[name]);
  return Number.isFinite(v) ? v : def;
}

async function issueVerificationCode(user, { forceNew = false } = {}) {
  const ttlMin = envNum('VERIFY_CODE_TTL_MIN', 15);
  const cooldownSec = envNum('VERIFY_RESEND_COOLDOWN_SEC', 60);

  const lastSent = user.emailVerificationSentAt ? user.emailVerificationSentAt.getTime() : 0;
  const inCooldown = lastSent && nowMs() - lastSent < cooldownSec * 1000;

  if (inCooldown && !forceNew) {
    return { sent: false, cooldown: true };
  }

  const code = gen6();
  const hash = await bcrypt.hash(code, 10);

  user.emailVerificationCodeHash = hash;
  user.emailVerificationExpiresAt = new Date(nowMs() + ttlMin * 60 * 1000);
  user.emailVerificationSentAt = new Date();
  user.emailVerificationAttempts = 0;
  user.emailVerificationLockedUntil = null;

  await user.save();

  const subject = 'SANTÉ TN — Code de vérification';
  const text =
    `Votre code de vérification est: ${code}\n\n` +
    `Ce code expire dans ${ttlMin} minutes.\n`;

  const html =
    `<p>Votre code de vérification est:</p>` +
    `<h2 style="letter-spacing:2px">${code}</h2>` +
    `<p>Ce code expire dans <b>${ttlMin} minutes</b>.</p>`;

  await sendEmail({ to: user.email, subject, text, html });

  if (String(process.env.MAIL_DEV_LOG).toLowerCase() === 'true') {
    console.log('[DEV] Verification code for', user.email, '=>', code);
  }

  return { sent: true, cooldown: false };
}

async function register(req, res) {
  try {
    const { fullName, cin, email, phone, password, birthday, region, address } = req.body;

    if (!fullName || String(fullName).trim().length < 3) {
      return res.status(400).json({ error: 'fullName is required (min 3 chars).' });
    }
    if (!cin || !isValidCIN(cin)) {
      return res.status(400).json({ error: 'cin is required (8 digits).' });
    }
    if (!email) return res.status(400).json({ error: 'email is required.' });
    if (!phone) return res.status(400).json({ error: 'phone is required.' });

    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'password is required (min 6 chars).' });
    }

    if (!birthday) return res.status(400).json({ error: 'birthday is required.' });
    const bd = new Date(birthday);
    if (Number.isNaN(bd.getTime())) {
      return res.status(400).json({ error: 'birthday is invalid (use YYYY-MM-DD).' });
    }

    // must be 16+
    const now = new Date();
    let age = now.getFullYear() - bd.getFullYear();
    const m = now.getMonth() - bd.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < bd.getDate())) age--;

    if (age < 16) {
      return res.status(400).json({ error: 'You must be at least 16 years old to create an account.' });
    }

    // ✅ region required + canonicalized
    const regionCanon = toCanonicalGovernorate(region);
    if (!regionCanon) {
      return res.status(400).json({
        error: `region is invalid. Allowed: ${TN_GOVERNORATES.join(', ')}`,
      });
    }

    if (!address || String(address).trim().length < 3) {
      return res.status(400).json({ error: 'address is required (min 3 chars).' });
    }

    const emailNorm = normalizeEmail(email);
    const phoneNorm = normalizePhone(phone);
    const cinNorm = String(cin).trim();

    const [emailExists, cinExists, phoneExists] = await Promise.all([
      User.findOne({ email: emailNorm }).lean(),
      User.findOne({ cin: cinNorm }).lean(),
      User.findOne({ phone: phoneNorm }).lean(),
    ]);

    if (emailExists) return res.status(409).json({ error: 'Email already in use.' });
    if (cinExists) return res.status(409).json({ error: 'CIN already in use.' });
    if (phoneExists) return res.status(409).json({ error: 'Phone already in use.' });

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      fullName: String(fullName).trim(),
      cin: cinNorm,
      email: emailNorm,
      phone: phoneNorm,
      birthday: bd,

      region: regionCanon,
      address: String(address).trim(),

      passwordHash,
      role: 'user',
      adminRegions: [],

      isVerified: false,
      verifiedAt: null,
    });

    try {
      await issueVerificationCode(user, { forceNew: true });
    } catch (mailErr) {
      console.error('[register][mail]', mailErr);
      return res.status(201).json({
        verificationRequired: true,
        email: user.email,
        mailSent: false,
        error: 'Account created but failed to send email. Please resend code.',
      });
    }

    return res.status(201).json({
      verificationRequired: true,
      email: user.email,
      mailSent: true,
      message: 'Verification code sent.',
    });
  } catch (err) {
    console.error('[register]', err);

    if (err && err.code === 11000) {
      const fields = Object.keys(err.keyPattern || {});
      const field = fields[0] || 'field';
      return res.status(409).json({ error: `${field} already in use.` });
    }

    return res.status(500).json({ error: 'Register failed.' });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required.' });
    }

    const emailNorm = normalizeEmail(email);
    const user = await User.findOne({ email: emailNorm });
    if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password.' });

    if (user.isVerified !== true) {
      try {
        const r = await issueVerificationCode(user, { forceNew: false });
        return res.status(403).json({
          error: 'Email not verified.',
          code: 'EMAIL_NOT_VERIFIED',
          email: user.email,
          sent: r.sent,
          cooldown: r.cooldown,
        });
      } catch (mailErr) {
        console.error('[login][mail]', mailErr);
        return res.status(403).json({
          error: 'Email not verified and failed to send code.',
          code: 'EMAIL_NOT_VERIFIED',
          email: user.email,
          sent: false,
        });
      }
    }

    const token = signToken(user);
    return res.json({ token, user: safeUser(user) });
  } catch (err) {
    console.error('[login]', err);
    return res.status(500).json({ error: 'Login failed.' });
  }
}

async function verifyEmail(req, res) {
  try {
    const email = normalizeEmail(req.body?.email);
    const code = String(req.body?.code || '').trim();

    if (!email) return res.status(400).json({ error: 'email is required.' });
    if (!/^\d{6}$/.test(code)) return res.status(400).json({ error: 'code is required (6 digits).' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    if (user.isVerified === true) {
      const token = signToken(user);
      return res.json({ token, user: safeUser(user) });
    }

    const lockedUntil = user.emailVerificationLockedUntil?.getTime?.() || 0;
    if (lockedUntil && lockedUntil > nowMs()) {
      const secs = Math.ceil((lockedUntil - nowMs()) / 1000);
      return res.status(429).json({ error: `Too many attempts. Try again in ${secs}s.` });
    }

    const exp = user.emailVerificationExpiresAt?.getTime?.() || 0;
    if (!user.emailVerificationCodeHash || !exp || exp < nowMs()) {
      return res.status(400).json({ error: 'Code expired. Please resend a new code.' });
    }

    const ok = await bcrypt.compare(code, user.emailVerificationCodeHash);
    if (!ok) {
      const maxAttempts = envNum('VERIFY_MAX_ATTEMPTS', 5);
      user.emailVerificationAttempts = Number(user.emailVerificationAttempts || 0) + 1;

      if (user.emailVerificationAttempts >= maxAttempts) {
        const lockMin = envNum('VERIFY_LOCK_MIN', 15);
        user.emailVerificationLockedUntil = new Date(nowMs() + lockMin * 60 * 1000);
      }

      await user.save();
      return res.status(400).json({ error: 'Invalid code.' });
    }

    user.isVerified = true;
    user.verifiedAt = new Date();

    user.emailVerificationCodeHash = null;
    user.emailVerificationExpiresAt = null;
    user.emailVerificationSentAt = null;
    user.emailVerificationAttempts = 0;
    user.emailVerificationLockedUntil = null;

    await user.save();

    const token = signToken(user);
    return res.json({ token, user: safeUser(user) });
  } catch (err) {
    console.error('[verifyEmail]', err);
    return res.status(500).json({ error: 'Verification failed.' });
  }
}

async function resendCode(req, res) {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!email) return res.status(400).json({ error: 'email is required.' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    if (user.isVerified === true) {
      return res.json({ ok: true, message: 'Already verified.' });
    }

    const r = await issueVerificationCode(user, { forceNew: false });
    if (!r.sent && r.cooldown) {
      return res.status(429).json({ error: 'Please wait before resending.' });
    }

    return res.json({ ok: true, message: 'Code sent.' });
  } catch (err) {
    console.error('[resendCode]', err);
    return res.status(500).json({ error: 'Failed to resend code.' });
  }
}

async function me(req, res) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user: safeUser(user) });
  } catch (err) {
    console.error('[me]', err);
    return res.status(500).json({ error: 'Failed to load profile.' });
  }
}
async function updateMe(req, res) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const { phone, region, address } = req.body || {};

    // ✅ phone (8 digits)
    if (phone !== undefined) {
      const phoneNorm = normalizePhone(phone);
      if (!/^\d{8}$/.test(phoneNorm)) {
        return res.status(400).json({ error: 'phone is invalid (8 digits).' });
      }
      user.phone = phoneNorm;
    }

    // ✅ region (canonical + enum)
    if (region !== undefined) {
      const regionCanon = toCanonicalGovernorate(region);
      if (!regionCanon) {
        return res.status(400).json({
          error: `region is invalid. Allowed: ${TN_GOVERNORATES.join(', ')}`,
        });
      }
      user.region = regionCanon;
    }

    // ✅ address
    if (address !== undefined) {
      const addr = String(address || '').trim();
      if (addr.length < 3) return res.status(400).json({ error: 'address is required (min 3 chars).' });
      user.address = addr;
    }

    await user.save();
    return res.json({ user: safeUser(user) });
  } catch (err) {
    console.error('[updateMe]', err);

    // duplicate unique fields (email/cin/phone)
    if (err && err.code === 11000) {
      const fields = Object.keys(err.keyPattern || {});
      const field = fields[0] || 'field';
      return res.status(409).json({ error: `${field} already in use.` });
    }

    return res.status(500).json({ error: 'Failed to update profile.' });
  }
}

async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'currentPassword and newPassword are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'newPassword must be at least 6 chars.' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const ok = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Current password is incorrect.' });

    user.passwordHash = await bcrypt.hash(String(newPassword), 12);
    await user.save();

    return res.json({ ok: true });
  } catch (err) {
    console.error('[changePassword]', err);
    return res.status(500).json({ error: 'Failed to change password.' });
  }
}

module.exports = { register, login, verifyEmail, resendCode, me, updateMe, changePassword };