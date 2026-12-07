import mongoose from 'mongoose';

const pointLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    type: { type: String, enum: ['earn', 'redeem'], required: true },
    delta: { type: Number, required: true },
    balanceAfter: { type: Number, required: true, min: 0 },
    description: { type: String, required: true, trim: true },
    voucherCode: { type: String, default: null },
  },
  { timestamps: true }
);

export const PointLog = mongoose.models.PointLog || mongoose.model('PointLog', pointLogSchema);
