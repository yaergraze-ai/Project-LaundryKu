import express from 'express';
import crypto from 'node:crypto';
import { User } from '../models/User.js';
import { PointLog } from '../models/PointLog.js';
import { Voucher } from '../models/Voucher.js';
import { Notification } from '../models/Notification.js';
import { requireAuth } from '../middleware/auth.js';

export const REDEEM_REWARDS = [
  {
    id: 'reward-5k',
    title: 'Potongan Rp 5.000',
    pointsCost: 100,
    discountValue: 5000,
    minOrderAmount: 15000,
    description: 'Berlaku untuk pesanan minimal Rp 15.000',
  },
  {
    id: 'reward-12k',
    title: 'Potongan Rp 12.000',
    pointsCost: 200,
    discountValue: 12000,
    minOrderAmount: 25000,
    description: 'Berlaku untuk pesanan minimal Rp 25.000',
  },
  {
    id: 'reward-35k',
    title: 'Potongan Rp 35.000',
    pointsCost: 500,
    discountValue: 35000,
    minOrderAmount: 50000,
    description: 'Berlaku untuk pesanan minimal Rp 50.000',
  },
];

export const pointsRouter = express.Router();

pointsRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const logs = await PointLog.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(60).lean();
    const points = req.user.points || 0;
    const tier = points >= 500 ? 'Gold' : points >= 100 ? 'Silver' : 'Bronze';
    const nextTier = tier === 'Bronze' ? { name: 'Silver', remaining: 100 - points } : tier === 'Silver' ? { name: 'Gold', remaining: 500 - points } : null;

    return res.json({
      sukses: true,
      data: {
        points,
        tier,
        nextTier,
        rewards: REDEEM_REWARDS,
        history: logs,
      },
      pesan: 'Data poin pelanggan berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

pointsRouter.post('/redeem', requireAuth, async (req, res, next) => {
  try {
    const rewardId = String(req.body?.rewardId || '').trim();
    const reward = REDEEM_REWARDS.find((r) => r.id === rewardId);
    if (!reward) {
      return res.status(400).json({ sukses: false, pesan: 'Pilihan penukaran poin tidak valid.' });
    }

    const updatedUser = await User.findOneAndUpdate(
      { _id: req.user._id, points: { $gte: reward.pointsCost } },
      { $inc: { points: -reward.pointsCost } },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(400).json({
        sukses: false,
        pesan: `Poin Anda belum mencukupi. Dibutuhkan ${reward.pointsCost} poin.`,
      });
    }

    const code = `POIN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(Date.now() + 30 * 86400000);
    let voucher;
    try {
      voucher = await Voucher.create({
        code,
        title: `Tukar Poin · ${reward.title}`,
        discountType: 'fixed',
        discountValue: reward.discountValue,
        minOrder: reward.minOrderAmount,
        maxDiscount: reward.discountValue,
        quota: 1,
        usedCount: 0,
        ownerId: req.user._id,
        expiresAt,
        isActive: true,
      });
    } catch (voucherErr) {
      // Refund deducted points if voucher creation fails
      await User.updateOne({ _id: req.user._id }, { $inc: { points: reward.pointsCost } }).catch(() => {});
      throw voucherErr;
    }

    const log = await PointLog.create({
      userId: updatedUser._id,
      type: 'redeem',
      delta: -reward.pointsCost,
      balanceAfter: updatedUser.points,
      description: `Tukar ${reward.pointsCost} poin menjadi voucher ${code}`,
      voucherCode: code,
    });

    await Notification.create({
      userId: updatedUser._id,
      title: `Voucher ${code} Siap Dipakai`,
      message: `Penukaran ${reward.pointsCost} poin berhasil. Gunakan kode ${code} saat memesan laundry (berlaku 30 hari).`,
    });

    return res.status(201).json({
      sukses: true,
      data: {
        voucher,
        points: updatedUser.points,
        log,
      },
      pesan: `Penukaran berhasil! Gunakan kode voucher ${code} pada pesanan berikutnya.`,
    });
  } catch (err) {
    next(err);
  }
});
