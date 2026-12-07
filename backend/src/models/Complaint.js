import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    ticketCode: { type: String, default: '', uppercase: true, trim: true },
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerName: { type: String, required: true, trim: true },
    subject: { type: String, required: [true, 'Judul kendala wajib diisi'], trim: true },
    description: { type: String, required: [true, 'Detail kendala wajib diisi'], trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['terbuka', 'diproses', 'selesai'],
      default: 'terbuka',
    },
    resolution: { type: String, default: '', trim: true },
    resolvedBy: { type: String, default: '' },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Complaint = mongoose.models.Complaint || mongoose.model('Complaint', complaintSchema);
