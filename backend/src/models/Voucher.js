import mongoose from 'mongoose';

const voucherSchema = new mongoose.Schema(
  {
    code: { type: String, required: [true, 'Kode voucher wajib diisi'], unique: true, uppercase: true, trim: true },
    title: { type: String, required: [true, 'Judul voucher wajib diisi'], trim: true },
    discountType: { type: String, enum: ['percent', 'fixed'], default: 'percent' },
    discountValue: { type: Number, required: true, min: 1 },
    minOrder: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, default: 50000, min: 0 },
    quota: { type: Number, default: 100, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    expiresAt: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Voucher = mongoose.models.Voucher || mongoose.model('Voucher', voucherSchema);
