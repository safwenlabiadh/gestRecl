// src/models/User.js
const mongoose = require('mongoose');
const { TN_GOVERNORATES, toCanonicalGovernorate } = require('../constants/regions');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, minlength: 3 },

    cin: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },

    birthday: { type: Date, required: true },

    region: {
      type: String,
      required: true,
      trim: true,
      enum: TN_GOVERNORATES,
      index: true,
    },

    address: { type: String, required: true, trim: true, minlength: 3 },

    passwordHash: { type: String, required: true },

    role: {
      type: String,
      enum: ['user', 'admin', 'superadmin'],
      default: 'user',
      index: true,
    },

    /**
     * ✅ IMPORTANT RULES:
     * - user/superadmin => adminRegions MUST be []
     * - admin => adminRegions can be:
     *    - []      => GLOBAL admin
     *    - [one]   => REGIONAL admin
     */
    adminRegions: {
      type: [String],
      default: [],
      validate: {
        validator(v) {
          if (!Array.isArray(v)) return false;

          // values must be valid governorates (empty [] is OK)
          const okValues = v.every((r) => TN_GOVERNORATES.includes(String(r)));
          if (!okValues) return false;

          if (this.role === 'admin') {
            // ✅ allow global (0) OR regional (1)
            return v.length <= 1;
          }

          // non-admin must have empty
          return v.length === 0;
        },
        message:
          'adminRegions must be empty (non-admin) or 0/1 valid region(s) (admin).',
      },
    },

    isVerified: { type: Boolean, default: false, index: true },
    verifiedAt: { type: Date, default: null },

    emailVerificationCodeHash: { type: String, default: null },
    emailVerificationExpiresAt: { type: Date, default: null },
    emailVerificationSentAt: { type: Date, default: null },

    emailVerificationAttempts: { type: Number, default: 0 },
    emailVerificationLockedUntil: { type: Date, default: null },
  },
  { timestamps: true }
);

/**
 * ✅ IMPORTANT: no "next" callback here (fixes: next is not a function)
 */
userSchema.pre('validate', function canonicalizeRegions() {
  // region
  if (this.region) {
    const raw = String(this.region).trim();
    this.region = toCanonicalGovernorate(raw) || raw;
  }

  // adminRegions (canonical + dedupe)
  if (Array.isArray(this.adminRegions)) {
    const normalized = this.adminRegions
      .map((r) => {
        const raw = String(r || '').trim();
        return toCanonicalGovernorate(raw) || raw;
      })
      .filter(Boolean);

    this.adminRegions = [...new Set(normalized)];
  }

  // ✅ if not admin, force empty
  if (this.role !== 'admin' && Array.isArray(this.adminRegions) && this.adminRegions.length) {
    this.adminRegions = [];
  }

  // ✅ if admin, keep only first (extra safety)
  if (this.role === 'admin' && Array.isArray(this.adminRegions) && this.adminRegions.length > 1) {
    this.adminRegions = [this.adminRegions[0]];
  }
});

/**
 * ✅ One governorate can belong to only ONE REGIONAL admin.
 * Global admins have [] so they are not part of this unique constraint.
 */
userSchema.index(
  { adminRegions: 1 },
  {
    unique: true,
    partialFilterExpression: { role: 'admin', 'adminRegions.0': { $exists: true } },
  }
);

module.exports = mongoose.model('User', userSchema);