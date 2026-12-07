import express from 'express';
import mongoose from 'mongoose';
import { Complaint } from '../models/Complaint.js';
import { Order } from '../models/Order.js';
import { Notification } from '../models/Notification.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const complaintsRouter = express.Router();
complaintsRouter.use(requireAuth, requireRole('member', 'staf', 'admin'));

complaintsRouter.get('/', async (req, res, next) => {
  try {
    const isOutlet = req.user.role === 'admin' || req.user.role === 'staf';
    const filter = isOutlet ? {} : { memberId: req.user._id };
    const items = await Complaint.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    return res.json({
      sukses: true,
      jumlah: items.length,
      data: items,
      pesan: 'Daftar komplain & garansi berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

complaintsRouter.post('/', async (req, res, next) => {
  try {
    const { orderId, ticketCode = '', subject, description } = req.body || {};
    if (!subject || !description) {
      return res.status(400).json({ sukses: false, pesan: 'Judul dan uraian kendala wajib diisi.' });
    }
    let resolvedTicket = String(ticketCode || '').trim().toUpperCase();
    let validOrderId = null;
    if (orderId && mongoose.isValidObjectId(orderId)) {
      const ord = await Order.findOne({ _id: orderId, memberId: req.user._id }).lean();
      if (ord) {
        validOrderId = ord._id;
        resolvedTicket = ord.ticketCode;
      }
    }

    const created = await Complaint.create({
      orderId: validOrderId,
      ticketCode: resolvedTicket,
      memberId: req.user._id,
      customerName: req.user.name,
      subject: String(subject).trim(),
      description: String(description).trim(),
      status: 'terbuka',
    });

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'complaint.create',
      targetType: 'Complaint',
      targetId: String(created._id),
      summary: `Komplain baru: ${created.subject} (${created.ticketCode || 'Umum'})`,
    });

    return res.status(201).json({
      sukses: true,
      data: created,
      pesan: 'Tiket komplain & garansi berhasil dikirim. Tim outlet segera menindaklanjuti.',
    });
  } catch (err) {
    next(err);
  }
});

complaintsRouter.put('/:id/resolve', requireRole('admin', 'staf'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID komplain tidak valid.' });
    }
    const { status = 'selesai', resolution = '' } = req.body || {};
    const updated = await Complaint.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status,
          resolution: String(resolution).trim(),
          resolvedBy: req.user.name,
          resolvedAt: status === 'selesai' ? new Date() : null,
        },
      },
      { new: true }
    );
    if (!updated) return res.status(404).json({ sukses: false, pesan: 'Komplain tidak ditemukan.' });

    await Notification.create({
      userId: updated.memberId,
      title: `Pembaruan Komplain: ${updated.subject}`,
      message: updated.resolution || `Status komplain Anda kini: ${updated.status}.`,
      orderId: updated.orderId,
    });

    return res.json({ sukses: true, data: updated, pesan: 'Tindak lanjut komplain berhasil disimpan.' });
  } catch (err) {
    next(err);
  }
});
