import crypto from 'node:crypto';
import { Service } from '../models/Service.js';
import { Voucher } from '../models/Voucher.js';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { AppError } from '../middleware/errorHandler.js';
import { calculateVoucherDiscount } from '../routes/vouchers.js';

export const STATUS_LABELS = {
  menunggu_jemput: 'Menunggu Dijemput',
  dijemput_kurir: 'Dijemput Kurir',
  antrean_cuci: 'Antrean Cuci',
  sedang_dicuci: 'Sedang Dicuci',
  setrika_packing: 'Setrika & Packing',
  siap_antar: 'Siap Diantar / Diambil',
  diantar_kurir: 'Diantar Kurir',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
};

export function generateTicketCode() {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomInt(1000, 10000);
  return `LDR-${yy}${mm}${dd}-${rand}`;
}

export function maskPhone(phone = '') {
  const s = String(phone);
  if (s.length < 7) return s;
  return `${s.slice(0, 4)}****${s.slice(-3)}`;
}

export async function computeOrderPricing({ items, pickupType = 'pickup_courier', deliveryType = 'deliver_courier', voucherCode }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError('Minimal pilih 1 layanan laundry.', 400);
  }

  const normalizedItems = [];
  let subtotal = 0;

  for (const row of items) {
    const qty = Number(row.qty ?? row.quantity ?? 1);
    if (!row.serviceId || Number.isNaN(qty) || qty < 0.5) {
      throw new AppError('Jumlah layanan minimal 0,5 kg atau 1 pcs.', 400);
    }

    const svc = await Service.findById(row.serviceId);
    if (!svc || !svc.isActive) {
      throw new AppError('Salah satu layanan yang dipilih tidak tersedia.', 400);
    }

    const lineSubtotal = Math.round(svc.price * qty);
    subtotal += lineSubtotal;
    normalizedItems.push({
      serviceId: svc._id,
      serviceName: svc.name,
      unit: svc.unit,
      price: svc.price,
      qty,
      subtotal: lineSubtotal,
    });
  }

  let deliveryFee = 0;
  if (subtotal < 50000) {
    if (pickupType === 'pickup_courier') deliveryFee += 5000;
    if (deliveryType === 'deliver_courier') deliveryFee += 5000;
  }

  let discountAmount = 0;
  let appliedVoucher = null;
  if (voucherCode && String(voucherCode).trim()) {
    const code = String(voucherCode).trim().toUpperCase();
    const voucher = await Voucher.findOne({ code });
    const result = calculateVoucherDiscount(voucher, subtotal);
    discountAmount = result.discountAmount;
    appliedVoucher = result.voucher;
  }

  const totalAmount = Math.max(0, subtotal + deliveryFee - discountAmount);
  return {
    normalizedItems,
    subtotal,
    deliveryFee,
    discountAmount,
    appliedVoucher,
    totalAmount,
  };
}

export async function safeNotifyMember({ order, title, message }) {
  if (!order || !order.memberId) {
    return null;
  }
  return Notification.create({
    userId: order.memberId,
    title,
    message,
    orderId: order._id,
  });
}

export async function awardLoyaltyPointsOnce(orderId) {
  const claimed = await Order.findOneAndUpdate(
    {
      _id: orderId,
      paymentStatus: 'lunas',
      pointsAwarded: { $ne: true },
    },
    { $set: { pointsAwarded: true } },
    { new: true }
  );

  if (!claimed || !claimed.memberId) {
    return 0;
  }

  const earned = Math.floor(Number(claimed.totalAmount || 0) / 1000);
  if (earned > 0) {
    await User.updateOne({ _id: claimed.memberId }, { $inc: { points: earned } });
  }
  return earned;
}

export function validateStatusTransition({ actor, order, nextStatus }) {
  if (!STATUS_LABELS[nextStatus]) {
    throw new AppError('Status pesanan tidak dikenali.', 400);
  }

  if (order.status === 'dibatalkan' || order.status === 'selesai') {
    throw new AppError('Pesanan yang sudah selesai atau dibatalkan tidak dapat diubah lagi.', 400);
  }

  if (nextStatus === 'selesai' && order.paymentStatus !== 'lunas') {
    throw new AppError(
      'Pesanan belum lunas. Konfirmasi pembayaran tunai/COD atau selesaikan pembayaran digital terlebih dahulu.',
      400
    );
  }

  const role = actor.role;
  const current = order.status;

  if (role === 'admin') {
    return true;
  }

  if (role === 'kurir') {
    const allowed =
      (current === 'menunggu_jemput' && nextStatus === 'dijemput_kurir') ||
      (current === 'dijemput_kurir' && nextStatus === 'antrean_cuci') ||
      (current === 'siap_antar' && nextStatus === 'diantar_kurir' && order.deliveryType === 'deliver_courier') ||
      (current === 'diantar_kurir' && nextStatus === 'selesai');

    if (!allowed) {
      throw new AppError(
        `Kurir tidak diizinkan mengubah status dari ${STATUS_LABELS[current]} ke ${STATUS_LABELS[nextStatus]}.`,
        403
      );
    }

    if (
      (current === 'dijemput_kurir' || current === 'diantar_kurir') &&
      order.courierId &&
      String(order.courierId) !== String(actor._id)
    ) {
      throw new AppError('Tugas ini sudah diklaim oleh kurir lain.', 403);
    }

    return true;
  }

  if (role === 'staf') {
    const allowed =
      (current === 'menunggu_jemput' && nextStatus === 'antrean_cuci') ||
      (current === 'antrean_cuci' && nextStatus === 'sedang_dicuci') ||
      (current === 'sedang_dicuci' && nextStatus === 'setrika_packing') ||
      (current === 'setrika_packing' && nextStatus === 'siap_antar') ||
      (current === 'siap_antar' && nextStatus === 'selesai' && order.deliveryType === 'self_pickup');

    if (!allowed) {
      throw new AppError(
        `Staf tidak diizinkan mengubah status dari ${STATUS_LABELS[current]} ke ${STATUS_LABELS[nextStatus]}.`,
        403
      );
    }
    return true;
  }

  throw new AppError('Akses ditolak.', 403);
}
