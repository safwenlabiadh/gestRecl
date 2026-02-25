const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const { connectDB } = require('../config/db');
const User = require('../models/User');

dotenv.config();

function normalizeEmail(email) {
  return String(email || '').toLowerCase().trim();
}
function normalizePhone(phone) {
  return String(phone || '').trim().replace(/\s+/g, '');
}
function isValidCIN(cin) {
  return /^[0-9]{8}$/.test(String(cin || '').trim());
}

async function main() {
  const uri = process.env.MONGODB_URI;
  await connectDB(uri);

  const fullName = String(process.env.SUPERADMIN_FULLNAME || 'Super Admin').trim();
  const cin = String(process.env.SUPERADMIN_CIN || '').trim();
  const email = normalizeEmail(process.env.SUPERADMIN_EMAIL);
  const phone = normalizePhone(process.env.SUPERADMIN_PHONE || '00000000');
  const password = String(process.env.SUPERADMIN_PASSWORD || '');

  const birthdayStr = String(process.env.SUPERADMIN_BIRTHDAY || '1990-01-01').trim();
  const address = String(process.env.SUPERADMIN_ADDRESS || 'N/A').trim();

  if (!email) throw new Error('Missing SUPERADMIN_EMAIL');
  if (!isValidCIN(cin)) throw new Error('Missing/invalid SUPERADMIN_CIN (8 digits)');
  if (!password || password.length < 6) throw new Error('Missing/weak SUPERADMIN_PASSWORD (min 6 chars)');

  const birthday = new Date(birthdayStr);
  if (Number.isNaN(birthday.getTime())) throw new Error('Invalid SUPERADMIN_BIRTHDAY (use YYYY-MM-DD)');

  const existing = await User.findOne({ $or: [{ email }, { cin }] });

  if (existing) {
    const changed = existing.role !== 'superadmin' || existing.isVerified !== true;

    existing.role = 'superadmin';
    existing.isVerified = true;
    existing.verifiedAt = existing.verifiedAt || new Date();

    if (changed) await existing.save();

    console.log('[seed-superadmin] Updated existing user to superadmin:', existing.email);
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await User.create({
    fullName,
    cin,
    email,
    phone,
    birthday,
    address,
    passwordHash,
    role: 'superadmin',
    isVerified: true,
    verifiedAt: new Date(),
  });

  console.log('[seed-superadmin] Created superadmin:', email);
  process.exit(0);
}

main().catch((err) => {
  console.error('[seed-superadmin] Failed:', err);
  process.exit(1);
});
