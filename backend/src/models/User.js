const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, minlength: 3 },

    cin: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },

    birthday: { type: Date, required: true },
    address: { type: String, required: true, trim: true, minlength: 3 },

    passwordHash: { type: String, required: true },

    // ✅ Roles
    role: {
      type: String,
      enum: ['user', 'admin', 'superadmin'],
      default: 'user',
      index: true,
    },

    // ✅ Email verification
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

module.exports = mongoose.model('User', userSchema);
