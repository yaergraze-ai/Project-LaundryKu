import mongoose from 'mongoose';

const outletSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: [true, 'Nama outlet wajib diisi'], trim: true },
    address: { type: String, required: [true, 'Alamat outlet wajib diisi'], trim: true },
    phone: { type: String, default: '081122000001', trim: true },
    openHours: { type: String, default: '07.00 – 21.00 WIB', trim: true },
    lat: { type: Number, default: -6.732023 },
    lng: { type: Number, default: 108.552316 },
    isMain: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Outlet = mongoose.models.Outlet || mongoose.model('Outlet', outletSchema);
