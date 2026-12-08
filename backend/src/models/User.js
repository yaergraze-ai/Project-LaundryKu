import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    recipientName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    fullAddress: { type: String, required: true, trim: true },
    district: { type: String, default: 'Cirebon', trim: true },
    notes: { type: String, default: '', trim: true },
    lat: { type: Number, default: -6.732023 },
    lng: { type: Number, default: 108.552316 },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Nama lengkap wajib diisi'], trim: true },
    email: {
      type: String,
      required: [true, 'Email wajib diisi'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    passwordHash: { type: String, default: null },
    role: {
      type: String,
      enum: ['member', 'kurir', 'staf', 'admin', 'superadmin'],
      default: 'member',
    },
    outletId: { type: mongoose.Schema.Types.ObjectId, ref: 'Outlet', default: null },
    avatarUrl: { type: String, default: '' },
    preferences: {
      scent: { type: String, default: 'Sakura Lembut', trim: true },
      orderNotif: { type: Boolean, default: true },
      promoNotif: { type: Boolean, default: true },
    },
    courierAvailable: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0 },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    twoFactorFailedAttempts: { type: Number, default: 0 },
    twoFactorLockUntil: { type: Date, default: null },
    twoFactor: {
      enabled: { type: Boolean, default: false },
      method: { type: String, enum: ['none', 'email', 'totp'], default: 'none' },
      totpSecret: { type: String, default: null },
      pendingTotpSecret: { type: String, default: null },
    },
    googleId: { type: String, sparse: true, index: true },
    emailVerifiedAt: { type: Date, default: null },
    points: { type: Number, default: 0, min: 0 },
    addresses: { type: [addressSchema], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const tier = this.points >= 500 ? 'Gold' : this.points >= 100 ? 'Silver' : 'Bronze';
  return {
    _id: this._id,
    id: this._id,
    name: this.name,
    email: this.email,
    phone: this.phone || '',
    role: this.role,
    emailVerifiedAt: this.emailVerifiedAt,
    hasGoogleLinked: Boolean(this.googleId),
    hasPassword: Boolean(this.passwordHash),
    avatarUrl: this.avatarUrl || '',
    outletId: this.outletId || null,
    courierAvailable: this.courierAvailable !== false,
    preferences: {
      scent: this.preferences?.scent || 'Sakura Lembut',
      orderNotif: this.preferences?.orderNotif !== false,
      promoNotif: this.preferences?.promoNotif !== false,
    },
    twoFactor: {
      enabled: Boolean(this.twoFactor?.enabled),
      method: this.twoFactor?.method || 'none',
    },
    isLocked: Boolean(this.lockUntil && this.lockUntil > new Date()),
    points: this.points || 0,
    tier,
    addresses: this.addresses || [],
    isActive: this.isActive,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
