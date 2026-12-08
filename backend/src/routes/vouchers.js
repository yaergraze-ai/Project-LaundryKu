import express from 'express';
import mongoose from 'mongoose';
import { Voucher } from '../models/Voucher.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth, optionalAuth, requireRole } from '../middleware/auth.js';

export function calculateVoucherDiscount(voucher, subtotal, userId = null) {
  if (!voucher || !voucher.isActive) {
    const err = new Error('Voucher tidak ditemukan atau sudah tidak aktif.');
    err.status = 400;
    throw err;
  }
  if (voucher.ownerId && (!userId || String(voucher.ownerId) !== String(userId))) {
    const err = new Error('Voucher pribadi ini hanya dapat digunakan oleh pemilik poinnya.');
    err.status = 403;
    throw err;
  }
  if (new Date(voucher.expiresAt) <= new Date()) {
    const err = new Error('Masa berlaku voucher sudah berakhir.');
    err.status = 400;
    throw err;
  }
  if (voucher.usedCount >= voucher.quota) {
    const err = new Error('Kuota penggunaan voucher sudah habis.');
    err.status = 400;
    throw err;
  }
  const amount = Number(subtotal || 0);
  if (amount < voucher.minOrder) {
    const err = new Error(
      `Minimal transaksi Rp ${voucher.minOrder.toLocaleString('id-ID')} untuk menggunakan voucher ${voucher.code}.`
    );
    err.status = 400;
    throw err;
  }

  let discountAmount = 0;
  if (voucher.discountType === 'percent') {
    discountAmount = Math.round((amount * voucher.discountValue) / 100);
    if (voucher.maxDiscount > 0) {
      discountAmount = Math.min(discountAmount, voucher.maxDiscount);
    }
  } else {
    discountAmount = Math.min(voucher.discountValue, amount);
  }

  return { discountAmount, voucher };
}

export const vouchersRouter = express.Router();

vouchersRouter.get('/', optionalAuth, async (req, res, next) => {
  try {
    const now = new Date();
    const showAll = req.query.all === 'true' && ['admin', 'superadmin'].includes(req.user?.role);
    const ownerScope = req.user
      ? { $or: [{ ownerId: null }, { ownerId: { $exists: false } }, { ownerId: req.user._id }] }
      : { $or: [{ ownerId: null }, { ownerId: { $exists: false } }] };
    const filter = showAll
      ? {}
      : {
          isActive: true,
          expiresAt: { $gt: now },
          $expr: { $lt: ['$usedCount', '$quota'] },
          ...ownerScope,
        };
    const raw = await Voucher.find(filter)
      .sort(showAll ? { createdAt: -1 } : { expiresAt: 1, createdAt: -1 })
      .lean();
    const vouchers = raw
      .map((v) => ({
        ...v,
        remainingQuota: Math.max(0, Number(v.quota || 0) - Number(v.usedCount || 0)),
        isPersonal: Boolean(v.ownerId),
        isExpired: Boolean(v.expiresAt && new Date(v.expiresAt) <= now),
      }))
      .sort((a, b) => {
        if (showAll) return 0;
        if (a.isPersonal !== b.isPersonal) return a.isPersonal ? -1 : 1;
        return new Date(a.expiresAt) - new Date(b.expiresAt);
      });
    return res.json({
      sukses: true,
      jumlah: vouchers.length,
      data: vouchers,
      pesan: 'Daftar voucher berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

vouchersRouter.post('/validate', optionalAuth, async (req, res, next) => {
  try {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const subtotal = Number(req.body?.subtotal || 0);
    if (!code) {
      return res.status(400).json({ sukses: false, pesan: 'Kode voucher wajib diisi.' });
    }

    const voucher = await Voucher.findOne({ code });
    const { discountAmount } = calculateVoucherDiscount(voucher, subtotal, req.user?._id || null);

    return res.json({
      sukses: true,
      data: {
        code: voucher.code,
        title: voucher.title,
        discountType: voucher.discountType,
        discountValue: voucher.discountValue,
        discountAmount,
      },
      pesan: `Voucher ${voucher.code} berhasil diterapkan (hemat Rp ${discountAmount.toLocaleString('id-ID')}).`,
    });
  } catch (err) {
    next(err);
  }
});

vouchersRouter.post('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const body = req.body || {};
    const created = await Voucher.create({
      code: String(body.code || '').trim().toUpperCase(),
      title: String(body.title || '').trim(),
      discountType: body.discountType || 'percent',
      discountValue: Number(body.discountValue || 0),
      minOrder: Number(body.minOrder || 0),
      maxDiscount: Number(body.maxDiscount || 50000),
      quota: Number(body.quota || 100),
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : new Date(Date.now() + 90 * 86400000),
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    });

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'voucher.create',
      targetType: 'Voucher',
      targetId: String(created._id),
      summary: `Membuat voucher ${created.code}`,
    });

    return res.status(201).json({
      sukses: true,
      data: created,
      pesan: 'Voucher baru berhasil dibuat.',
    });
  } catch (err) {
    next(err);
  }
});

vouchersRouter.put('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID voucher tidak valid.' });
    }
    const body = req.body || {};
    const update = {};
    if (body.code !== undefined) update.code = String(body.code).trim().toUpperCase();
    if (body.title !== undefined) update.title = String(body.title).trim();
    if (body.discountType !== undefined) update.discountType = body.discountType;
    if (body.discountValue !== undefined) update.discountValue = Number(body.discountValue);
    if (body.minOrder !== undefined) update.minOrder = Number(body.minOrder);
    if (body.maxDiscount !== undefined) update.maxDiscount = Number(body.maxDiscount);
    if (body.quota !== undefined) update.quota = Number(body.quota);
    if (body.expiresAt !== undefined) update.expiresAt = new Date(body.expiresAt);
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);

    const updated = await Voucher.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return res.status(404).json({ sukses: false, pesan: 'Voucher tidak ditemukan.' });
    }
    return res.json({
      sukses: true,
      data: updated,
      pesan: 'Voucher berhasil diperbarui.',
    });
  } catch (err) {
    next(err);
  }
});

vouchersRouter.delete('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID voucher tidak valid.' });
    }
    const deleted = await Voucher.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ sukses: false, pesan: 'Voucher tidak ditemukan.' });
    }
    return res.json({
      sukses: true,
      data: { _id: deleted._id },
      pesan: 'Voucher berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
});
