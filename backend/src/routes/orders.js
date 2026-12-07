import express from 'express';
import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { Voucher } from '../models/Voucher.js';
import { Review } from '../models/Review.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { normalizePhone } from '../utils/phone.js';
import {
  STATUS_LABELS,
  generateTicketCode,
  maskPhone,
  computeOrderPricing,
  safeNotifyMember,
  awardLoyaltyPointsOnce,
  validateStatusTransition,
} from '../services/orderService.js';

export const ordersRouter = express.Router();

// Public ticket tracking (privacy-safe)
ordersRouter.get('/track/:ticketCode', async (req, res, next) => {
  try {
    const code = String(req.params.ticketCode || '').trim().toUpperCase();
    const order = await Order.findOne({ ticketCode: code }).lean();
    if (!order) {
      return res.status(404).json({
        sukses: false,
        pesan: `Nomor resi ${code} tidak ditemukan. Periksa kembali kode resi Anda.`,
      });
    }

    return res.json({
      sukses: true,
      data: {
        _id: order._id,
        ticketCode: order.ticketCode,
        customerName: order.customerName,
        customerPhoneMasked: maskPhone(order.customerPhone),
        items: order.items,
        pickupType: order.pickupType,
        deliveryType: order.deliveryType,
        pickupSlot: order.pickupSlot,
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        discountAmount: order.discountAmount,
        totalAmount: order.totalAmount,
        paymentFee: order.paymentFee,
        grandTotal: order.grandTotal,
        actualWeightKg: order.actualWeightKg,
        status: order.status,
        statusLabel: STATUS_LABELS[order.status] || order.status,
        paymentStatus: order.paymentStatus,
        courierName: order.courierName,
        statusHistory: order.statusHistory,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
      pesan: 'Data pelacakan pesanan ditemukan.',
    });
  } catch (err) {
    next(err);
  }
});

ordersRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const filter = {};
    const role = req.user.role;

    if (role === 'member') {
      filter.memberId = req.user._id;
    } else if (role === 'kurir') {
      if (req.query.scope === 'mine') {
        filter.courierId = req.user._id;
      } else {
        filter.$or = [
          { status: 'menunggu_jemput', pickupType: 'pickup_courier' },
          { status: 'siap_antar', deliveryType: 'deliver_courier' },
          { courierId: req.user._id },
        ];
      }
    }

    if (req.query.status && req.query.status !== 'all') {
      filter.status = String(req.query.status);
    }
    if (req.query.paymentStatus && req.query.paymentStatus !== 'all') {
      filter.paymentStatus = String(req.query.paymentStatus);
    }
    if (req.query.q) {
      const escaped = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchCond = [
        { ticketCode: { $regex: escaped, $options: 'i' } },
        { customerName: { $regex: escaped, $options: 'i' } },
        { customerPhone: { $regex: escaped, $options: 'i' } },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
        delete filter.$or;
      } else {
        filter.$or = searchCond;
      }
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(200);
    return res.json({
      sukses: true,
      jumlah: orders.length,
      data: orders,
      pesan: 'Daftar pesanan berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

ordersRouter.get('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'Format ID pesanan tidak valid.' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ sukses: false, pesan: 'Pesanan tidak ditemukan.' });
    }

    if (req.user.role === 'member' && String(order.memberId) !== String(req.user._id)) {
      return res.status(403).json({ sukses: false, pesan: 'Anda tidak berhak melihat pesanan ini.' });
    }

    const review = order.hasReview ? await Review.findOne({ orderId: order._id }).lean() : null;
    const result = order.toObject();
    result.statusLabel = STATUS_LABELS[order.status] || order.status;
    result.review = review;

    return res.json({
      sukses: true,
      data: result,
      pesan: 'Detail pesanan berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

ordersRouter.post('/', requireAuth, async (req, res, next) => {
  try {
    const body = req.body || {};
    const isStaffWalkIn =
      Boolean(body.isWalkIn) && (req.user.role === 'staf' || req.user.role === 'admin');

    const pickupType = body.pickupType || (isStaffWalkIn ? 'dropoff' : 'pickup_courier');
    const deliveryType = body.deliveryType || (isStaffWalkIn ? 'self_pickup' : 'deliver_courier');

    const pricing = await computeOrderPricing({
      items: body.items,
      pickupType,
      deliveryType,
      voucherCode: body.voucherCode,
    });

    const customerName = isStaffWalkIn
      ? String(body.customerName || '').trim()
      : String(body.customerName || req.user.name).trim();
    const customerPhone = normalizePhone(
      isStaffWalkIn ? body.customerPhone : body.customerPhone || req.user.phone || '081200000000'
    );
    const customerEmail = isStaffWalkIn
      ? String(body.customerEmail || '').trim().toLowerCase()
      : req.user.email;

    if (!customerName || !customerPhone) {
      throw new AppError('Nama dan nomor HP pelanggan wajib diisi.', 400);
    }

    if (pickupType === 'pickup_courier' && !String(body.pickupAddress || '').trim()) {
      throw new AppError('Alamat penjemputan wajib diisi untuk layanan Jemput Kurir.', 400);
    }

    const initialStatus = pickupType === 'pickup_courier' ? 'menunggu_jemput' : 'antrean_cuci';
    const ticketCode = generateTicketCode();

    const order = await Order.create({
      ticketCode,
      memberId: isStaffWalkIn ? null : req.user._id,
      isWalkIn: isStaffWalkIn,
      customerName,
      customerEmail,
      customerPhone,
      items: pricing.normalizedItems,
      pickupType,
      deliveryType,
      pickupAddress: String(body.pickupAddress || '').trim(),
      pickupSlot: String(body.pickupSlot || 'Hari ini · 10:00 – 12:00 WIB').trim(),
      deliveryAddress: String(body.deliveryAddress || body.pickupAddress || '').trim(),
      notes: String(body.notes || '').trim(),
      subtotal: pricing.subtotal,
      deliveryFee: pricing.deliveryFee,
      discountAmount: pricing.discountAmount,
      voucherCode: pricing.appliedVoucher ? pricing.appliedVoucher.code : null,
      totalAmount: pricing.totalAmount,
      paymentFee: 0,
      grandTotal: pricing.totalAmount,
      status: initialStatus,
      paymentStatus: 'belum_bayar',
      statusHistory: [
        {
          status: initialStatus,
          label: STATUS_LABELS[initialStatus],
          actorName: req.user.name,
          actorRole: req.user.role,
          note: isStaffWalkIn ? 'Pesanan walk-in diterima di kasir outlet.' : 'Pesanan baru dibuat oleh member.',
        },
      ],
    });

    if (pricing.appliedVoucher) {
      await Voucher.updateOne({ _id: pricing.appliedVoucher._id }, { $inc: { usedCount: 1 } });
    }

    await safeNotifyMember({
      order,
      title: `Pesanan ${order.ticketCode} dibuat`,
      message: `Pesanan Anda sedang berstatus ${STATUS_LABELS[initialStatus]}. Total Rp ${order.totalAmount.toLocaleString('id-ID')}.`,
    });

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: isStaffWalkIn ? 'order.walkin_create' : 'order.create',
      targetType: 'Order',
      targetId: String(order._id),
      summary: `Pesanan ${order.ticketCode} atas nama ${order.customerName} (Rp ${order.totalAmount.toLocaleString('id-ID')})`,
    });

    return res.status(201).json({
      sukses: true,
      data: order,
      pesan: 'Pesanan laundry berhasil dibuat.',
    });
  } catch (err) {
    next(err);
  }
});

ordersRouter.put('/:id/status', requireAuth, requireRole('kurir', 'staf', 'admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID pesanan tidak valid.' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ sukses: false, pesan: 'Pesanan tidak ditemukan.' });
    }

    const nextStatus = String(req.body?.status || '').trim();
    validateStatusTransition({ actor: req.user, order, nextStatus });

    if (req.body?.actualWeightKg !== undefined && req.body.actualWeightKg !== null && req.body.actualWeightKg !== '') {
      const weight = Number(req.body.actualWeightKg);
      if (!Number.isNaN(weight) && weight >= 0) {
        order.actualWeightKg = weight;
      }
    }

    if (nextStatus === 'dijemput_kurir' || nextStatus === 'diantar_kurir') {
      order.courierId = req.user._id;
      order.courierName = req.user.name;
    } else if (nextStatus === 'siap_antar') {
      // Reset courierId so any available delivery courier can claim delivery
      order.courierId = null;
      order.courierName = null;
    }

    order.status = nextStatus;
    order.statusHistory.push({
      status: nextStatus,
      label: STATUS_LABELS[nextStatus],
      actorName: req.user.name,
      actorRole: req.user.role,
      note: String(req.body?.note || '').trim(),
    });

    await order.save();

    await safeNotifyMember({
      order,
      title: `Status ${order.ticketCode}: ${STATUS_LABELS[nextStatus]}`,
      message:
        String(req.body?.note || '').trim() ||
        `Pesanan Anda kini berada pada tahap ${STATUS_LABELS[nextStatus]}.`,
    });

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'order.status',
      targetType: 'Order',
      targetId: String(order._id),
      summary: `${order.ticketCode} diperbarui ke ${STATUS_LABELS[nextStatus]}`,
    });

    return res.json({
      sukses: true,
      data: order,
      pesan: `Status pesanan diperbarui menjadi ${STATUS_LABELS[nextStatus]}.`,
    });
  } catch (err) {
    next(err);
  }
});

ordersRouter.put('/:id/pay/confirm', requireAuth, requireRole('kurir', 'staf', 'admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID pesanan tidak valid.' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ sukses: false, pesan: 'Pesanan tidak ditemukan.' });
    }

    if (order.paymentStatus !== 'lunas') {
      order.paymentStatus = 'lunas';
      order.payment = {
        ...(order.payment?.toObject ? order.payment.toObject() : order.payment || {}),
        method: order.payment?.method || 'cod',
        channel: order.payment?.channel || 'cod',
        channelLabel: order.payment?.channelLabel || 'Tunai / COD',
        grossAmount: order.grandTotal || order.totalAmount,
        paidAt: new Date(),
      };
      order.statusHistory.push({
        status: order.status,
        label: 'Pembayaran Lunas (Tunai/COD)',
        actorName: req.user.name,
        actorRole: req.user.role,
        note: String(req.body?.note || 'Pembayaran tunai/COD dikonfirmasi oleh petugas.').trim(),
      });
      await order.save();
    }

    const earnedPoints = await awardLoyaltyPointsOnce(order._id);

    await safeNotifyMember({
      order,
      title: `Pembayaran ${order.ticketCode} Lunas`,
      message:
        earnedPoints > 0
          ? `Pembayaran telah dikonfirmasi lunas. Anda mendapatkan +${earnedPoints} poin loyalitas!`
          : 'Pembayaran pesanan Anda telah dikonfirmasi lunas.',
    });

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'order.pay_confirm',
      targetType: 'Order',
      targetId: String(order._id),
      summary: `Konfirmasi pembayaran tunai/COD ${order.ticketCode}`,
    });

    const refreshed = await Order.findById(order._id);
    return res.json({
      sukses: true,
      data: refreshed,
      pesan: 'Pembayaran tunai/COD berhasil dikonfirmasi lunas.',
    });
  } catch (err) {
    next(err);
  }
});

ordersRouter.put('/:id/cancel', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID pesanan tidak valid.' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ sukses: false, pesan: 'Pesanan tidak ditemukan.' });
    }

    if (req.user.role === 'member') {
      if (String(order.memberId) !== String(req.user._id)) {
        return res.status(403).json({ sukses: false, pesan: 'Anda tidak berhak membatalkan pesanan ini.' });
      }
      if (!['menunggu_jemput', 'antrean_cuci'].includes(order.status) || order.paymentStatus === 'lunas') {
        return res.status(400).json({
          sukses: false,
          pesan: 'Pesanan yang sudah diproses atau dibayar tidak dapat dibatalkan mandiri. Hubungi outlet via chat.',
        });
      }
    } else if (req.user.role === 'kurir') {
      return res.status(403).json({ sukses: false, pesan: 'Kurir tidak dapat membatalkan pesanan.' });
    } else if (order.status === 'selesai') {
      return res.status(400).json({ sukses: false, pesan: 'Pesanan yang sudah selesai tidak dapat dibatalkan.' });
    }

    order.status = 'dibatalkan';
    order.statusHistory.push({
      status: 'dibatalkan',
      label: STATUS_LABELS.dibatalkan,
      actorName: req.user.name,
      actorRole: req.user.role,
      note: String(req.body?.reason || 'Dibatalkan atas permintaan.').trim(),
    });
    await order.save();

    await safeNotifyMember({
      order,
      title: `Pesanan ${order.ticketCode} Dibatalkan`,
      message: String(req.body?.reason || 'Pesanan Anda telah dibatalkan.').trim(),
    });

    return res.json({
      sukses: true,
      data: order,
      pesan: 'Pesanan berhasil dibatalkan.',
    });
  } catch (err) {
    next(err);
  }
});

ordersRouter.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID pesanan tidak valid.' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ sukses: false, pesan: 'Pesanan tidak ditemukan.' });
    }

    if (req.user.role === 'member') {
      if (String(order.memberId) !== String(req.user._id)) {
        return res.status(403).json({ sukses: false, pesan: 'Anda tidak berhak menghapus pesanan ini.' });
      }
      if (!['menunggu_jemput', 'antrean_cuci', 'dibatalkan'].includes(order.status) || order.paymentStatus === 'lunas') {
        return res.status(400).json({
          sukses: false,
          pesan: 'Hanya pesanan awal yang belum dibayar atau dibatalkan yang dapat dihapus.',
        });
      }
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({ sukses: false, pesan: 'Hanya admin atau pemilik pesanan awal yang dapat menghapus pesanan.' });
    }

    await order.deleteOne();

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'order.delete',
      targetType: 'Order',
      targetId: String(order._id),
      summary: `Menghapus pesanan ${order.ticketCode}`,
    });

    return res.json({
      sukses: true,
      data: { _id: order._id },
      pesan: 'Pesanan berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
});
