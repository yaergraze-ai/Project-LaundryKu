import express from 'express';
import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { Voucher } from '../models/Voucher.js';
import { Review } from '../models/Review.js';
import { Outlet } from '../models/Outlet.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth, optionalAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { normalizePhone } from '../utils/phone.js';
import {
  STATUS_LABELS,
  SERVICE_ADDONS,
  generateTicketCode,
  maskPhone,
  computeOrderPricing,
  safeNotifyMember,
  awardLoyaltyPointsOnce,
  validateStatusTransition,
} from '../services/orderService.js';
import { expireOverdueOrders } from '../services/midtransService.js';

export const ordersRouter = express.Router();

// Public addons catalog
ordersRouter.get('/addons', (_req, res) => {
  return res.json({
    sukses: true,
    jumlah: SERVICE_ADDONS.length,
    data: SERVICE_ADDONS,
    pesan: 'Daftar tambahan layanan berhasil dimuat.',
  });
});

// Public price & shipping estimator
ordersRouter.post('/estimate', optionalAuth, async (req, res, next) => {
  try {
    const body = req.body || {};
    const pricing = await computeOrderPricing({
      items: body.items,
      addons: body.addons,
      pickupType: body.pickupType || 'pickup_courier',
      deliveryType: body.deliveryType || 'deliver_courier',
      voucherCode: body.voucherCode,
      userId: req.user?._id || null,
    });
    return res.json({
      sukses: true,
      data: {
        items: pricing.normalizedItems,
        addons: pricing.normalizedAddons,
        addonsTotal: pricing.addonsTotal,
        subtotal: pricing.subtotal,
        deliveryFee: pricing.deliveryFee,
        discountAmount: pricing.discountAmount,
        totalAmount: pricing.totalAmount,
        freeShippingThreshold: 50000,
      },
      pesan: 'Estimasi biaya berhasil dihitung.',
    });
  } catch (err) {
    next(err);
  }
});

// Public ticket tracking (privacy-safe)
ordersRouter.get('/track/:ticketCode', async (req, res, next) => {
  try {
    const code = String(req.params.ticketCode || '').trim().toUpperCase();
    await expireOverdueOrders({ ticketCode: code });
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
        outletName: order.outletName || 'LaundryKu Kesambi',
        customerName: order.customerName,
        customerPhoneMasked: maskPhone(order.customerPhone),
        items: order.items,
        addons: order.addons || [],
        addonsTotal: order.addonsTotal || 0,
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
        weightAdjustment: order.weightAdjustment,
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

// Courier COD deposit summary (must be placed before /:id)
ordersRouter.get('/courier/cod-summary', requireAuth, requireRole('kurir', 'staf', 'admin'), async (req, res, next) => {
  try {
    const isKurir = req.user.role === 'kurir';
    const match = {
      paymentStatus: 'lunas',
      'payment.channel': { $in: ['cod', 'cash'] },
      ...(isKurir ? { courierId: req.user._id } : { courierId: { $ne: null } }),
    };
    const [codOrders, codAgg] = await Promise.all([
      Order.find(match)
        .select('ticketCode customerName totalAmount courierId courierName courierCodSettled courierCodSettledAt payment.paidAt')
        .sort({ 'payment.paidAt': -1 })
        .limit(100)
        .lean(),
      Order.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            unsettledAmount: {
              $sum: { $cond: [{ $eq: ['$courierCodSettled', true] }, 0, '$totalAmount'] },
            },
            settledAmount: {
              $sum: { $cond: [{ $eq: ['$courierCodSettled', true] }, '$totalAmount', 0] },
            },
            unsettledCount: {
              $sum: { $cond: [{ $eq: ['$courierCodSettled', true] }, 0, 1] },
            },
          },
        },
      ]),
    ]);

    const agg = codAgg[0] || { unsettledAmount: 0, settledAmount: 0, unsettledCount: 0 };
    const unsettledAmount = Number(agg.unsettledAmount || 0);
    const settledAmount = Number(agg.settledAmount || 0);

    return res.json({
      sukses: true,
      data: {
        unsettledAmount,
        settledAmount,
        totalCollected: unsettledAmount + settledAmount,
        unsettledCount: Number(agg.unsettledCount || 0),
        orders: codOrders,
      },
      pesan: 'Rekap setoran tunai/COD kurir berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

ordersRouter.put('/courier/cod-settle', requireAuth, requireRole('staf', 'admin'), async (req, res, next) => {
  try {
    const { orderIds = [], courierId } = req.body || {};
    const filter = {
      paymentStatus: 'lunas',
      'payment.channel': { $in: ['cod', 'cash'] },
      courierCodSettled: { $ne: true },
    };
    if (Array.isArray(orderIds) && orderIds.length > 0) {
      filter._id = { $in: orderIds.filter((id) => mongoose.isValidObjectId(id)) };
    } else if (courierId && mongoose.isValidObjectId(courierId)) {
      filter.courierId = courierId;
    } else {
      return res.status(400).json({ sukses: false, pesan: 'Pilih pesanan atau kurir yang akan disetor.' });
    }

    const result = await Order.updateMany(filter, {
      $set: { courierCodSettled: true, courierCodSettledAt: new Date() },
    });

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'courier.cod_settle',
      targetType: 'Order',
      targetId: String(courierId || 'batch'),
      summary: `Menerima setoran COD untuk ${result.modifiedCount} pesanan`,
    });

    return res.json({
      sukses: true,
      data: { settledCount: result.modifiedCount },
      pesan: `Setoran COD untuk ${result.modifiedCount} pesanan berhasil dicatat.`,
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
    if (req.query.outletId && mongoose.isValidObjectId(req.query.outletId)) {
      filter.outletId = req.query.outletId;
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

    const ordersScope = role === 'member' ? { memberId: req.user._id } : {};
    await expireOverdueOrders(ordersScope);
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
    await expireOverdueOrders({ _id: req.params.id });
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ sukses: false, pesan: 'Pesanan tidak ditemukan.' });
    }

    if (req.user.role === 'member' && String(order.memberId) !== String(req.user._id)) {
      return res.status(403).json({ sukses: false, pesan: 'Anda tidak berhak melihat pesanan ini.' });
    }
    if (req.user.role === 'kurir') {
      const canSee =
        (order.courierId && String(order.courierId) === String(req.user._id)) ||
        (order.status === 'menunggu_jemput' && order.pickupType === 'pickup_courier') ||
        (order.status === 'siap_antar' && order.deliveryType === 'deliver_courier');
      if (!canSee) {
        return res.status(403).json({ sukses: false, pesan: 'Kurir hanya dapat melihat detail tugas penjemputan/pengantaran miliknya.' });
      }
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
  let claimedVoucherId = null;
  try {
    const body = req.body || {};
    const isStaffWalkIn =
      Boolean(body.isWalkIn) && ['staf', 'admin', 'superadmin'].includes(req.user.role);

    const pickupType = body.pickupType || (isStaffWalkIn ? 'dropoff' : 'pickup_courier');
    const deliveryType = body.deliveryType || (isStaffWalkIn ? 'self_pickup' : 'deliver_courier');

    const pricing = await computeOrderPricing({
      items: body.items,
      addons: body.addons,
      pickupType,
      deliveryType,
      voucherCode: body.voucherCode,
      userId: isStaffWalkIn ? null : req.user._id,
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

    const resolvedPickupAddress = String(body.pickupAddress || '').trim();
    const resolvedDeliveryAddress = String(body.deliveryAddress || body.pickupAddress || '').trim();

    if (pickupType === 'pickup_courier' && !resolvedPickupAddress) {
      throw new AppError('Alamat penjemputan wajib diisi untuk layanan Jemput Kurir.', 400);
    }
    if (deliveryType === 'deliver_courier' && !resolvedDeliveryAddress) {
      throw new AppError('Alamat pengantaran wajib diisi untuk layanan Antar Kurir.', 400);
    }

    // Resolve outlet if provided
    let outletId = null;
    let outletName = 'LaundryKu Kesambi';
    if (body.outletId && mongoose.isValidObjectId(body.outletId)) {
      const foundOutlet = await Outlet.findById(body.outletId).lean();
      if (foundOutlet) {
        outletId = foundOutlet._id;
        outletName = foundOutlet.name;
      }
    }

    // Atomic voucher quota claim (prevents concurrent overuse race)
    if (pricing.appliedVoucher) {
      const claimed = await Voucher.findOneAndUpdate(
        {
          _id: pricing.appliedVoucher._id,
          isActive: true,
          expiresAt: { $gt: new Date() },
          $expr: { $lt: ['$usedCount', '$quota'] },
        },
        { $inc: { usedCount: 1 } },
        { new: true }
      );
      if (!claimed) {
        throw new AppError('Kuota voucher ini baru saja habis digunakan.', 400);
      }
      claimedVoucherId = claimed._id;
    }

    const initialStatus = pickupType === 'pickup_courier' ? 'menunggu_jemput' : 'antrean_cuci';
    const ticketCode = generateTicketCode();

    const order = await Order.create({
      ticketCode,
      outletId,
      outletName,
      memberId: isStaffWalkIn ? null : req.user._id,
      isWalkIn: isStaffWalkIn,
      customerName,
      customerEmail,
      customerPhone,
      items: pricing.normalizedItems,
      addons: pricing.normalizedAddons,
      addonsTotal: pricing.addonsTotal,
      pickupType,
      deliveryType,
      pickupAddress: resolvedPickupAddress,
      pickupLat: body.pickupLat !== undefined && body.pickupLat !== null ? Number(body.pickupLat) : null,
      pickupLng: body.pickupLng !== undefined && body.pickupLng !== null ? Number(body.pickupLng) : null,
      pickupSlot: String(body.pickupSlot || 'Hari ini · 10:00 – 12:00 WIB').trim(),
      deliveryAddress: resolvedDeliveryAddress,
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
          note: isStaffWalkIn ? 'Pesanan langsung diterima di kasir outlet.' : 'Pesanan baru dibuat oleh pelanggan.',
        },
      ],
    });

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
    if (claimedVoucherId) {
      await Voucher.updateOne({ _id: claimedVoucherId, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }).catch(() => {});
    }
    next(err);
  }
});

// 1-Click Reorder for member
ordersRouter.post('/:id/reorder', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID pesanan tidak valid.' });
    }
    const prev = await Order.findById(req.params.id).lean();
    if (!prev) {
      return res.status(404).json({ sukses: false, pesan: 'Pesanan tidak ditemukan.' });
    }
    if (req.user.role === 'member' && String(prev.memberId) !== String(req.user._id)) {
      return res.status(403).json({ sukses: false, pesan: 'Anda tidak berhak mengulang pesanan ini.' });
    }

    const pricing = await computeOrderPricing({
      items: prev.items.map((it) => ({ serviceId: it.serviceId, qty: it.qty })),
      addons: (prev.addons || []).map((a) => a.code),
      pickupType: prev.pickupType,
      deliveryType: prev.deliveryType,
    });

    const initialStatus = prev.pickupType === 'pickup_courier' ? 'menunggu_jemput' : 'antrean_cuci';
    const order = await Order.create({
      ticketCode: generateTicketCode(),
      outletId: prev.outletId || null,
      outletName: prev.outletName || 'LaundryKu Kesambi',
      memberId: req.user._id,
      isWalkIn: false,
      customerName: req.user.name,
      customerEmail: req.user.email,
      customerPhone: req.user.phone || prev.customerPhone,
      items: pricing.normalizedItems,
      addons: pricing.normalizedAddons,
      addonsTotal: pricing.addonsTotal,
      pickupType: prev.pickupType,
      deliveryType: prev.deliveryType,
      pickupAddress: prev.pickupAddress,
      pickupLat: prev.pickupLat,
      pickupLng: prev.pickupLng,
      pickupSlot: prev.pickupSlot,
      deliveryAddress: prev.deliveryAddress,
      notes: prev.notes,
      subtotal: pricing.subtotal,
      deliveryFee: pricing.deliveryFee,
      discountAmount: 0,
      voucherCode: null,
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
          note: `Pesan ulang dari resi ${prev.ticketCode}.`,
        },
      ],
    });

    await safeNotifyMember({
      order,
      title: `Pesan Ulang ${order.ticketCode} Berhasil`,
      message: `Pesanan ulang dari ${prev.ticketCode} telah dibuat. Total Rp ${order.totalAmount.toLocaleString('id-ID')}.`,
    });

    return res.status(201).json({
      sukses: true,
      data: order,
      pesan: `Pesanan ulang ${order.ticketCode} berhasil dibuat.`,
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

    const setUpdate = { status: nextStatus };
    if (req.body?.actualWeightKg !== undefined && req.body.actualWeightKg !== null && req.body.actualWeightKg !== '') {
      const weight = Number(req.body.actualWeightKg);
      if (!Number.isNaN(weight) && weight > 0) {
        setUpdate.actualWeightKg = weight;
        // If order is unpaid and has kiloan item, calculate revised total for member confirmation
        const kiloItem = order.items.find((it) => String(it.unit).toLowerCase() === 'kg');
        if (kiloItem && order.paymentStatus !== 'lunas' && Math.abs(weight - kiloItem.qty) >= 0.1) {
          const deltaSubtotal = Math.round((weight - kiloItem.qty) * kiloItem.price);
          const revisedSubtotal = Math.max(0, order.subtotal + deltaSubtotal);
          let revisedDelivery = 0;
          if (revisedSubtotal < 50000) {
            if (order.pickupType === 'pickup_courier') revisedDelivery += 5000;
            if (order.deliveryType === 'deliver_courier') revisedDelivery += 5000;
          }
          const revisedTotal = Math.max(0, revisedSubtotal + revisedDelivery - (order.discountAmount || 0));
          if (revisedTotal !== order.totalAmount) {
            setUpdate.weightAdjustment = {
              originalTotal: order.totalAmount,
              revisedTotal,
              actualWeightKg: weight,
              status: 'pending',
              note: `Berat timbang aktual ${weight} kg (estimasi awal ${kiloItem.qty} kg).`,
              updatedAt: new Date(),
            };
          }
        }
      }
    }

    const isCourierClaim = nextStatus === 'dijemput_kurir' || nextStatus === 'diantar_kurir';
    if (isCourierClaim) {
      setUpdate.courierId = req.user._id;
      setUpdate.courierName = req.user.name;
    } else if (nextStatus === 'siap_antar') {
      setUpdate.courierId = null;
      setUpdate.courierName = null;
    }

    const atomicFilter = {
      _id: order._id,
      status: order.status,
      ...(isCourierClaim ? { $or: [{ courierId: null }, { courierId: req.user._id }] } : {}),
    };

    const updatedOrder = await Order.findOneAndUpdate(
      atomicFilter,
      {
        $set: setUpdate,
        $push: {
          statusHistory: {
            status: nextStatus,
            label: STATUS_LABELS[nextStatus],
            actorName: req.user.name,
            actorRole: req.user.role,
            note: String(req.body?.note || '').trim(),
            at: new Date(),
          },
        },
      },
      { new: true }
    );

    if (!updatedOrder) {
      return res.status(409).json({
        sukses: false,
        pesan: 'Pesanan sudah diperbarui atau diklaim oleh petugas lain. Muat ulang halaman.',
      });
    }

    await safeNotifyMember({
      order: updatedOrder,
      title: `Status ${updatedOrder.ticketCode}: ${STATUS_LABELS[nextStatus]}`,
      message:
        setUpdate.weightAdjustment
          ? `Berat aktual tercatat ${setUpdate.actualWeightKg} kg. Mohon konfirmasi penyesuaian tagihan di detail pesanan.`
          : String(req.body?.note || '').trim() ||
            `Pesanan Anda kini berada pada tahap ${STATUS_LABELS[nextStatus]}.`,
    });

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'order.status',
      targetType: 'Order',
      targetId: String(updatedOrder._id),
      summary: `${updatedOrder.ticketCode} diperbarui ke ${STATUS_LABELS[nextStatus]}`,
    });

    return res.json({
      sukses: true,
      data: updatedOrder,
      pesan: `Status pesanan diperbarui menjadi ${STATUS_LABELS[nextStatus]}.`,
    });
  } catch (err) {
    next(err);
  }
});

// Member approves/rejects weight adjustment
ordersRouter.put('/:id/weight-confirm', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID pesanan tidak valid.' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ sukses: false, pesan: 'Pesanan tidak ditemukan.' });
    if (req.user.role === 'member' && String(order.memberId) !== String(req.user._id)) {
      return res.status(403).json({ sukses: false, pesan: 'Anda tidak berhak mengonfirmasi pesanan ini.' });
    }
    if (order.paymentStatus === 'lunas') {
      return res.status(400).json({ sukses: false, pesan: 'Pesanan yang sudah lunas tidak dapat disesuaikan beratnya.' });
    }
    if (order.weightAdjustment?.status !== 'pending') {
      return res.status(400).json({ sukses: false, pesan: 'Tidak ada penyesuaian berat yang menunggu persetujuan.' });
    }

    const decision = String(req.body?.decision || 'approve').toLowerCase();
    if (decision === 'approve') {
      const revisedTotal = order.weightAdjustment.revisedTotal;
      const hadPendingDigital = order.paymentStatus === 'menunggu_pembayaran' && Boolean(order.payment?.midtransOrderId);
      order.totalAmount = revisedTotal;
      order.paymentFee = 0;
      order.grandTotal = revisedTotal;
      if (hadPendingDigital) {
        // Clear stale Midtrans invoice so customer cannot pay old lower grossAmount
        order.paymentStatus = 'belum_bayar';
        order.payment = {};
      }
      order.weightAdjustment.status = 'approved';
      order.statusHistory.push({
        status: order.status,
        label: 'Berat Timbang Disetujui',
        actorName: req.user.name,
        actorRole: req.user.role,
        note: hadPendingDigital
          ? `Pelanggan menyetujui berat ${order.weightAdjustment.actualWeightKg} kg (total Rp ${order.totalAmount.toLocaleString('id-ID')}). Tagihan digital lama direset agar sesuai nominal baru.`
          : `Pelanggan menyetujui berat ${order.weightAdjustment.actualWeightKg} kg (total Rp ${order.totalAmount.toLocaleString('id-ID')}).`,
      });
    } else {
      order.weightAdjustment.status = 'rejected';
      order.statusHistory.push({
        status: order.status,
        label: 'Berat Timbang Ditinjau Ulang',
        actorName: req.user.name,
        actorRole: req.user.role,
        note: String(req.body?.note || 'Pelanggan meminta pengecekan ulang berat timbangan.').trim(),
      });
    }
    await order.save();

    return res.json({
      sukses: true,
      data: order,
      pesan:
        decision === 'approve'
          ? 'Penyesuaian berat dan total tagihan berhasil disetujui.'
          : 'Permintaan tinjau ulang timbangan telah dikirim ke outlet.',
    });
  } catch (err) {
    next(err);
  }
});

// Courier release / report failed pickup or delivery task
ordersRouter.put('/:id/courier-release', requireAuth, requireRole('kurir', 'admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID pesanan tidak valid.' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ sukses: false, pesan: 'Pesanan tidak ditemukan.' });

    if (req.user.role === 'kurir' && String(order.courierId) !== String(req.user._id)) {
      return res.status(403).json({ sukses: false, pesan: 'Anda hanya dapat melepas tugas yang sedang Anda pegang.' });
    }
    if (!['dijemput_kurir', 'diantar_kurir'].includes(order.status)) {
      return res.status(400).json({ sukses: false, pesan: 'Pesanan tidak sedang berada dalam tugas kurir.' });
    }

    const reason = String(req.body?.reason || 'Alamat belum dapat dihubungi, dikembalikan ke antrean kurir.').trim();
    const revertStatus = order.status === 'dijemput_kurir' ? 'menunggu_jemput' : 'siap_antar';

    order.status = revertStatus;
    order.courierId = null;
    order.courierName = null;
    order.statusHistory.push({
      status: revertStatus,
      label: `Kurir Melepas Tugas (${STATUS_LABELS[revertStatus]})`,
      actorName: req.user.name,
      actorRole: req.user.role,
      note: reason,
    });
    await order.save();

    await safeNotifyMember({
      order,
      title: `Pembaruan Kurir ${order.ticketCode}`,
      message: `${reason} Pesanan Anda akan segera dijadwalkan ulang oleh kurir lain.`,
    });

    return res.json({
      sukses: true,
      data: order,
      pesan: 'Tugas berhasil dilepas dan dikembalikan ke antrean.',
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

    if (order.status === 'dibatalkan') {
      return res.status(400).json({
        sukses: false,
        pesan: 'Pesanan yang dibatalkan tidak dapat dikonfirmasi lunas.',
      });
    }

    if (req.user.role === 'kurir' && (!order.courierId || String(order.courierId) !== String(req.user._id))) {
      return res.status(403).json({
        sukses: false,
        pesan: 'Kurir hanya dapat mengonfirmasi tunai/COD pada pesanan yang sedang diklaimnya.',
      });
    }

    const updated = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: { $ne: 'lunas' }, status: { $ne: 'dibatalkan' } },
      {
        $set: {
          paymentStatus: 'lunas',
          paymentFee: 0,
          grandTotal: order.totalAmount,
          'payment.method': 'cod',
          'payment.channel': 'cod',
          'payment.channelLabel': 'Tunai / COD',
          'payment.grossAmount': order.totalAmount,
          'payment.paidAt': new Date(),
        },
        $push: {
          statusHistory: {
            status: order.status,
            label: 'Pembayaran Lunas (Tunai/COD)',
            actorName: req.user.name,
            actorRole: req.user.role,
            note: String(req.body?.note || 'Pembayaran tunai/COD dikonfirmasi oleh petugas.').trim(),
            at: new Date(),
          },
        },
      },
      { new: true }
    );

    const earnedPoints = await awardLoyaltyPointsOnce(order._id);

    if (updated) {
      await safeNotifyMember({
        order: updated,
        title: `Pembayaran ${updated.ticketCode} Lunas`,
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
        targetId: String(updated._id),
        summary: `Konfirmasi pembayaran tunai/COD ${updated.ticketCode}`,
      });
    }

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

    if (order.status === 'dibatalkan') {
      return res.status(400).json({ sukses: false, pesan: 'Pesanan ini sudah dibatalkan sebelumnya.' });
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

    // Atomic transition prevents concurrent cancel requests from refunding voucher quota twice
    const cancelled = await Order.findOneAndUpdate(
      { _id: order._id, status: { $ne: 'dibatalkan' } },
      {
        $set: { status: 'dibatalkan' },
        $push: {
          statusHistory: {
            status: 'dibatalkan',
            label: STATUS_LABELS.dibatalkan,
            actorName: req.user.name,
            actorRole: req.user.role,
            note: String(req.body?.reason || 'Dibatalkan atas permintaan.').trim(),
            at: new Date(),
          },
        },
      },
      { new: true }
    );

    if (!cancelled) {
      return res.status(400).json({ sukses: false, pesan: 'Pesanan ini sudah dibatalkan sebelumnya.' });
    }

    // Refund voucher usage quota exactly once when order transitions to dibatalkan
    if (cancelled.voucherCode) {
      await Voucher.updateOne(
        { code: cancelled.voucherCode, usedCount: { $gt: 0 } },
        { $inc: { usedCount: -1 } }
      );
    }

    await safeNotifyMember({
      order: cancelled,
      title: `Pesanan ${cancelled.ticketCode} Dibatalkan`,
      message: String(req.body?.reason || 'Pesanan Anda telah dibatalkan.').trim(),
    });

    return res.json({
      sukses: true,
      data: cancelled,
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
    } else if (!['admin', 'superadmin'].includes(req.user.role)) {
      return res.status(403).json({ sukses: false, pesan: 'Hanya admin atau pemilik pesanan awal yang dapat menghapus pesanan.' });
    }

    // Atomic delete prevents concurrent DELETE requests from refunding voucher quota twice
    const deleted = await Order.findOneAndDelete({ _id: order._id });
    if (!deleted) {
      return res.status(404).json({ sukses: false, pesan: 'Pesanan sudah dihapus sebelumnya.' });
    }

    if (deleted.voucherCode && deleted.status !== 'dibatalkan') {
      await Voucher.updateOne(
        { code: deleted.voucherCode, usedCount: { $gt: 0 } },
        { $inc: { usedCount: -1 } }
      );
    }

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
