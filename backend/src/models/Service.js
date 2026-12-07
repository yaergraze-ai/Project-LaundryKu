import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: [true, 'Nama layanan wajib diisi'], trim: true },
    category: {
      type: String,
      enum: ['kiloan', 'satuan', 'express', 'sepatu_tas', 'bedcover'],
      default: 'kiloan',
    },
    unit: {
      type: String,
      enum: ['kg', 'pcs', 'pasang'],
      default: 'kg',
    },
    price: { type: Number, required: [true, 'Harga layanan wajib diisi'], min: [0, 'Harga tidak boleh negatif'] },
    etaHours: { type: Number, default: 24, min: 1 },
    description: { type: String, default: '', trim: true },
    imageKey: { type: String, default: 'service-express-shirt.jpg', trim: true },
    isPopular: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Service = mongoose.models.Service || mongoose.model('Service', serviceSchema);
