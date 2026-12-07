import express from 'express';
import mongoose from 'mongoose';
import { Notification } from '../models/Notification.js';
import { requireAuth } from '../middleware/auth.js';

export const notificationsRouter = express.Router();

notificationsRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const items = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    const unreadCount = items.filter((n) => !n.isRead).length;
    return res.json({
      sukses: true,
      jumlah: items.length,
      unreadCount,
      data: items,
      pesan: 'Notifikasi berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.put('/read-all', requireAuth, async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { $set: { isRead: true } });
    return res.json({
      sukses: true,
      pesan: 'Semua notifikasi ditandai sudah dibaca.',
    });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.put('/:id/read', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID notifikasi tidak valid.' });
    }
    const item = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!item) {
      return res.status(404).json({ sukses: false, pesan: 'Notifikasi tidak ditemukan.' });
    }
    return res.json({
      sukses: true,
      data: item,
      pesan: 'Notifikasi ditandai sudah dibaca.',
    });
  } catch (err) {
    next(err);
  }
});
