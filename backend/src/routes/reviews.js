import express from 'express';
import mongoose from 'mongoose';
import { Review } from '../models/Review.js';
import { Order } from '../models/Order.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const reviewsRouter = express.Router();

reviewsRouter.get('/', async (_req, res, next) => {
  try {
    const reviews = await Review.find({ isPublished: true }).sort({ createdAt: -1 }).limit(30).lean();
    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1))
        : 5.0;

    return res.json({
      sukses: true,
      jumlah: totalReviews,
      summary: { averageRating, totalReviews },
      data: reviews,
      pesan: 'Ulasan pelanggan berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.post('/:orderId', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.orderId)) {
      return res.status(400).json({ sukses: false, pesan: 'ID pesanan tidak valid.' });
    }

    const order = await Order.findById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ sukses: false, pesan: 'Pesanan tidak ditemukan.' });
    }
    if (String(order.memberId) !== String(req.user._id)) {
      return res.status(403).json({ sukses: false, pesan: 'Anda hanya dapat mengulas pesanan Anda sendiri.' });
    }
    if (order.status !== 'selesai') {
      return res.status(400).json({ sukses: false, pesan: 'Ulasan hanya dapat diberikan setelah pesanan selesai.' });
    }

    const rating = Number(req.body?.rating);
    if (Number.isNaN(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ sukses: false, pesan: 'Rating harus antara 1 sampai 5 bintang.' });
    }

    const existing = await Review.findOne({ orderId: order._id });
    if (existing) {
      return res.status(409).json({ sukses: false, pesan: 'Pesanan ini sudah pernah Anda ulas.' });
    }

    const serviceSummary = order.items.map((i) => i.serviceName).join(', ');
    const review = await Review.create({
      orderId: order._id,
      memberId: req.user._id,
      customerName: req.user.name,
      serviceSummary,
      rating,
      comment: String(req.body?.comment || '').trim(),
      isPublished: true,
    });

    order.hasReview = true;
    await order.save();

    return res.status(201).json({
      sukses: true,
      data: review,
      pesan: 'Terima kasih atas ulasan Anda!',
    });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.put('/:id/reply', requireAuth, requireRole('admin', 'staf'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID ulasan tidak valid.' });
    }
    const adminReply = String(req.body?.adminReply || '').trim();
    if (!adminReply) {
      return res.status(400).json({ sukses: false, pesan: 'Isi balasan tidak boleh kosong.' });
    }
    const updated = await Review.findByIdAndUpdate(
      req.params.id,
      { $set: { adminReply, repliedAt: new Date() } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ sukses: false, pesan: 'Ulasan tidak ditemukan.' });
    return res.json({ sukses: true, data: updated, pesan: 'Balasan ulasan berhasil disimpan.' });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.delete('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID ulasan tidak valid.' });
    }
    const deleted = await Review.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ sukses: false, pesan: 'Ulasan tidak ditemukan.' });
    }
    await Order.updateOne({ _id: deleted.orderId }, { $set: { hasReview: false } });
    return res.json({
      sukses: true,
      data: { _id: deleted._id },
      pesan: 'Ulasan berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
});
