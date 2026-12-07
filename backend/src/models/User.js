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
      enum: ['member', 'kurir', 'staf', 'admin'],
      default: 'member',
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
    points: this.points || 0,
    tier,
    addresses: this.addresses || [],
    isActive: this.isActive,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
