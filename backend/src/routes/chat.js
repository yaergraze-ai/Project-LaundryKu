import express from 'express';
import mongoose from 'mongoose';
import { ChatMessage } from '../models/ChatMessage.js';
import { Order } from '../models/Order.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const chatRouter = express.Router();

chatRouter.use(requireAuth, requireRole('member', 'staf', 'admin'));

chatRouter.get('/threads', async (req, res, next) => {
  try {
    const isOutlet = ['staf', 'admin', 'superadmin'].includes(req.user.role);
    const match = isOutlet ? {} : { memberId: req.user._id };
    const threads = await ChatMessage.aggregate([
      { $match: match },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$threadKey',
          threadKey: { $first: '$threadKey' },
          orderId: { $first: '$orderId' },
          memberId: { $first: '$memberId' },
          memberName: { $first: '$memberName' },
          lastMessage: { $first: '$body' },
          lastSenderRole: { $first: '$senderRole' },
          lastAt: { $first: '$createdAt' },
          unreadCount: {
            $sum: {
              $cond: [
                { $eq: [isOutlet ? '$isReadByOutlet' : '$isReadByMember', false] },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { lastAt: -1 } },
      { $limit: 100 },
      { $project: { _id: 0 } },
    ]);

    return res.json({
      sukses: true,
      jumlah: threads.length,
      data: threads,
      pesan: 'Daftar percakapan berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

chatRouter.get('/messages', async (req, res, next) => {
  try {
    const isOutlet = ['staf', 'admin', 'superadmin'].includes(req.user.role);
    let threadKey = String(req.query.threadKey || '').trim();
    if (!threadKey && !isOutlet) {
      threadKey = `member:${req.user._id}`;
    }
    if (!threadKey) {
      return res.status(400).json({ sukses: false, pesan: 'Parameter threadKey wajib diisi.' });
    }

    const filter = { threadKey };
    if (!isOutlet) {
      filter.memberId = req.user._id;
    }

    const messages = (await ChatMessage.find(filter).sort({ createdAt: -1 }).limit(150).lean()).reverse();

    if (!isOutlet) {
      await ChatMessage.updateMany(
        { threadKey, memberId: req.user._id, isReadByMember: false },
        { $set: { isReadByMember: true } }
      );
    } else {
      await ChatMessage.updateMany({ threadKey, isReadByOutlet: false }, { $set: { isReadByOutlet: true } });
    }

    return res.json({
      sukses: true,
      jumlah: messages.length,
      data: messages,
      pesan: 'Pesan percakapan berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

chatRouter.post('/messages', async (req, res, next) => {
  try {
    const body = String(req.body?.body || '').trim();
    if (!body) {
      return res.status(400).json({ sukses: false, pesan: 'Isi pesan tidak boleh kosong.' });
    }

    const isOutlet = ['staf', 'admin', 'superadmin'].includes(req.user.role);
    const orderId =
      req.body?.orderId && mongoose.isValidObjectId(req.body.orderId) ? req.body.orderId : null;

    let threadKey;
    let memberId;
    let memberName;

    if (!isOutlet) {
      // Strictly derive threadKey server-side for members to prevent thread hijacking (IDOR)
      memberId = req.user._id;
      memberName = req.user.name;
      if (orderId) {
        const owned = await Order.findOne({ _id: orderId, memberId: req.user._id }).lean();
        if (!owned) {
          return res.status(403).json({
            sukses: false,
            pesan: 'Anda hanya dapat mengirim chat pada pesanan milik Anda sendiri.',
          });
        }
        threadKey = `order:${orderId}`;
      } else {
        threadKey = `member:${req.user._id}`;
      }
    } else {
      threadKey = String(req.body?.threadKey || '').trim();
      if (!threadKey) {
        return res.status(400).json({ sukses: false, pesan: 'threadKey wajib diisi saat membalas pesan.' });
      }
      const existing = await ChatMessage.findOne({ threadKey }).lean();
      if (existing) {
        memberId = existing.memberId;
        memberName = existing.memberName;
      } else if (req.body?.memberId && mongoose.isValidObjectId(req.body.memberId)) {
        const u = await User.findById(req.body.memberId);
        if (!u) return res.status(404).json({ sukses: false, pesan: 'Pelanggan tidak ditemukan.' });
        memberId = u._id;
        memberName = u.name;
      } else {
        return res.status(404).json({ sukses: false, pesan: 'Percakapan tidak ditemukan.' });
      }
    }

    const msg = await ChatMessage.create({
      threadKey,
      orderId,
      memberId,
      memberName,
      senderId: req.user._id,
      senderName: req.user.name,
      senderRole: req.user.role,
      body,
      isReadByMember: !isOutlet,
      isReadByOutlet: isOutlet,
    });

    if (isOutlet) {
      await Notification.create({
        userId: memberId,
        title: `Pesan baru dari ${req.user.name} (LaundryKu)`,
        message: body.slice(0, 120),
        orderId,
      });
    }

    return res.status(201).json({
      sukses: true,
      data: msg,
      pesan: 'Pesan berhasil dikirim.',
    });
  } catch (err) {
    next(err);
  }
});
