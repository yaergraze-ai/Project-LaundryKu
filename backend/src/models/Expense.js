import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Keterangan pengeluaran wajib diisi'], trim: true },
    category: {
      type: String,
      enum: ['bahan_baku', 'listrik_air', 'gaji', 'operasional', 'lainnya'],
      default: 'operasional',
    },
    amount: { type: Number, required: [true, 'Nominal pengeluaran wajib diisi'], min: 1 },
    date: { type: Date, default: Date.now },
    note: { type: String, default: '', trim: true },
    actorName: { type: String, default: 'Admin Outlet' },
  },
  { timestamps: true }
);

export const Expense = mongoose.models.Expense || mongoose.model('Expense', expenseSchema);
