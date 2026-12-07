import mongoose from 'mongoose';

const inventoryItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Nama bahan baku wajib diisi'], trim: true },
    category: {
      type: String,
      enum: ['deterjen', 'pewangi', 'plastik', 'peralatan', 'lainnya'],
      default: 'deterjen',
    },
    stock: { type: Number, required: true, min: 0, default: 0 },
    minStock: { type: Number, min: 0, default: 5 },
    unit: { type: String, default: 'liter', trim: true },
    costPerUnit: { type: Number, min: 0, default: 0 },
    updatedBy: { type: String, default: 'Admin Outlet' },
  },
  { timestamps: true }
);

export const InventoryItem =
  mongoose.models.InventoryItem || mongoose.model('InventoryItem', inventoryItemSchema);
