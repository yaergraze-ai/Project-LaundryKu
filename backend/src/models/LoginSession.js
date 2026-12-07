import mongoose from 'mongoose';

const loginSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenVersion: { type: Number, default: 0 },
    deviceName: { type: String, default: 'Perangkat', trim: true },
    platform: { type: String, enum: ['web', 'android', 'api'], default: 'web' },
    ipAddress: { type: String, default: '', trim: true },
    lastActiveAt: { type: Date, default: Date.now },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const LoginSession = mongoose.models.LoginSession || mongoose.model('LoginSession', loginSessionSchema);
