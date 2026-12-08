import express from 'express';
import mongoose from 'mongoose';
import { Expense } from '../models/Expense.js';
import { Order } from '../models/Order.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getWibDateString } from '../utils/security.js';

export const expensesRouter = express.Router();
expensesRouter.use(requireAuth, requireRole('admin', 'staf'));

expensesRouter.get('/', async (_req, res, next) => {
  try {
    const [expenses, expenseAgg, orderAgg] = await Promise.all([
      Expense.find({}).sort({ date: -1, createdAt: -1 }).limit(120).lean(),
      Expense.aggregate([
        {
          $group: {
            _id: null,
            totalExpenses: { $sum: '$amount' },
          },
        },
      ]),
      Order.aggregate([
        { $match: { paymentStatus: 'lunas', status: { $ne: 'dibatalkan' } } },
        {
          $group: {
            _id: null,
            omzetLunas: { $sum: '$totalAmount' },
            cashOmzet: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      { $eq: ['$payment.channel', null] },
                      { $eq: ['$payment.channel', 'cod'] },
                      { $eq: ['$payment.channel', 'cash'] },
                    ],
                  },
                  '$totalAmount',
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

    const totalExpenses = Number(expenseAgg[0]?.totalExpenses || 0);
    const omzetLunas = Number(orderAgg[0]?.omzetLunas || 0);
    const cashOmzet = Number(orderAgg[0]?.cashOmzet || 0);
    const digitalOmzet = omzetLunas - cashOmzet;
    const netProfit = omzetLunas - totalExpenses;

    return res.json({
      sukses: true,
      jumlah: expenses.length,
      summary: {
        omzetLunas,
        cashOmzet,
        digitalOmzet,
        totalExpenses,
        netProfit,
      },
      data: expenses,
      pesan: 'Laporan keuangan & pengeluaran berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

expensesRouter.get('/report.csv', async (_req, res, next) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: -1 }).limit(300).lean();
    const header = 'TicketCode,Tanggal,Pelanggan,Status,Pembayaran,Kanal,Total,BiayaAdmin,GrandTotal';
    const rows = orders.map((o) => {
      const esc = (v) => {
        const s = String(v ?? '');
        const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
        return `"${safe.replace(/"/g, '""')}"`;
      };
      return [
        esc(o.ticketCode),
        esc(getWibDateString(new Date(o.createdAt))),
        esc(o.customerName),
        esc(o.status),
        esc(o.paymentStatus),
        esc(o.payment?.channel || 'cod'),
        o.totalAmount || 0,
        o.paymentFee || 0,
        o.grandTotal || o.totalAmount || 0,
      ].join(',');
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="laporan-laundryku.csv"');
    return res.send('\uFEFF' + [header, ...rows].join('\n'));
  } catch (err) {
    next(err);
  }
});

expensesRouter.post('/', async (req, res, next) => {
  try {
    const { title, category = 'operasional', amount, date, note = '' } = req.body || {};
    if (!title || !amount || Number(amount) <= 0) {
      return res.status(400).json({ sukses: false, pesan: 'Keterangan dan nominal pengeluaran wajib diisi.' });
    }
    const created = await Expense.create({
      title: String(title).trim(),
      category,
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
      note: String(note).trim(),
      actorName: req.user.name,
    });
    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'expense.create',
      targetType: 'Expense',
      targetId: String(created._id),
      summary: `Mencatat pengeluaran ${created.title} (Rp ${created.amount.toLocaleString('id-ID')})`,
    });
    return res.status(201).json({ sukses: true, data: created, pesan: 'Pengeluaran berhasil dicatat.' });
  } catch (err) {
    next(err);
  }
});

expensesRouter.delete('/:id', requireRole('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID pengeluaran tidak valid.' });
    }
    const deleted = await Expense.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ sukses: false, pesan: 'Pengeluaran tidak ditemukan.' });
    return res.json({ sukses: true, data: { _id: deleted._id }, pesan: 'Pengeluaran berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
});
