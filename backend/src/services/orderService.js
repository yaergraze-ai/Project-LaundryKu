import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Service } from '../models/Service.js';
import { Voucher } from '../models/Voucher.js';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { PointLog } from '../models/PointLog.js';
import { Notification } from '../models/Notification.js';
import { AppError } from '../middleware/errorHandler.js';
import { calculateVoucherDiscount } from '../routes/vouchers.js';
import { getWibNow } from '../utils/security.js';
import { sendOrderUpdateWhatsApp } from './whatsappService.js';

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

export const SERVICE_ADDONS = [
  { code: 'PARFUM_SAKURA', name: 'Parfum Sakura Lembut', price: 3000, description: 'Wangi bunga sakura tahan lama hingga 7 hari' },
  { code: 'PARFUM_LAVENDER', name: 'Parfum Lavender Segar', price: 3000, description: 'Aroma lavender menenangkan untuk seprai & baju' },
  { code: 'ANTI_NODA', name: 'Perawatan Noda Membandel', price: 5000, description: 'Penanganan khusus noda minyak, tinta, atau kerah' },
  { code: 'VAKUM_PACK', name: 'Kemasan Vakum Anti-Lembap', price: 4000, description: 'Cocok untuk bed cover, selimut, atau pakaian simpanan' },
  { code: 'HANGER_RAPI', name: 'Gantung Hanger & Cover', price: 3000, description: 'Kemeja & jas diantar gantung agar tidak kusut' },
];

export function generateTicketCode(baseDate = new Date()) {
  const wib = getWibNow(baseDate);
  const yy = String(wib.getUTCFullYear()).slice(-2);
  const mm = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(wib.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomInt(1000, 10000);
  return `LDR-${yy}${mm}${dd}-${rand}`;
}

export function maskPhone(phone = '') {
  const s = String(phone);
  if (s.length < 7) return s;
  return `${s.slice(0, 4)}****${s.slice(-3)}`;
}

export function normalizeAddons(addonCodes = []) {
  if (!Array.isArray(addonCodes) || addonCodes.length === 0) {
    return { normalizedAddons: [], addonsTotal: 0 };
  }
  const uniqueCodes = [...new Set(addonCodes.map((c) => String(typeof c === 'string' ? c : c?.code || '').trim().toUpperCase()))];
  const normalizedAddons = [];
  let addonsTotal = 0;
  for (const code of uniqueCodes) {
    const found = SERVICE_ADDONS.find((a) => a.code === code);
    if (found) {
      normalizedAddons.push({ code: found.code, name: found.name, price: found.price });
      addonsTotal += found.price;
    }
  }
  return { normalizedAddons, addonsTotal };
}

export async function computeOrderPricing({
  items,
  addons = [],
  pickupType = 'pickup_courier',
  deliveryType = 'deliver_courier',
  voucherCode,
  userId = null,
}) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError('Minimal pilih 1 layanan laundry.', 400);
  }

  const parsedRows = items.map((row) => {
    const qty = Number(row.qty ?? row.quantity ?? 1);
    if (!row.serviceId || !mongoose.isValidObjectId(row.serviceId) || Number.isNaN(qty) || qty < 0.5) {
      throw new AppError('Jumlah layanan minimal 0,5 kg atau 1 pcs.', 400);
    }
    return { serviceId: String(row.serviceId), qty };
  });

  // Single batch query instead of N+1 Service.findById loop
  const uniqueIds = [...new Set(parsedRows.map((r) => r.serviceId))];
  const serviceDocs = await Service.find({ _id: { $in: uniqueIds }, isActive: true }).lean();
  const serviceMap = new Map(serviceDocs.map((s) => [String(s._id), s]));

  const normalizedItems = [];
  let itemsSubtotal = 0;

  for (const row of parsedRows) {
    const svc = serviceMap.get(row.serviceId);
    if (!svc) {
      throw new AppError('Salah satu layanan yang dipilih tidak tersedia.', 400);
    }
    const lineSubtotal = Math.round(svc.price * row.qty);
    itemsSubtotal += lineSubtotal;
    normalizedItems.push({
      serviceId: svc._id,
      serviceName: svc.name,
      unit: svc.unit,
      price: svc.price,
      qty: row.qty,
      subtotal: lineSubtotal,
    });
  }

  const { normalizedAddons, addonsTotal } = normalizeAddons(addons);
  const subtotal = itemsSubtotal + addonsTotal;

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
    const result = calculateVoucherDiscount(voucher, subtotal, userId);
    discountAmount = result.discountAmount;
    appliedVoucher = result.voucher;
  }

  const totalAmount = Math.max(0, subtotal + deliveryFee - discountAmount);
  return {
    normalizedItems,
    normalizedAddons,
    addonsTotal,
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
  const notif = await Notification.create({
    userId: order.memberId,
    title,
    message,
    orderId: order._id,
  });

  try {
    const member = await User.findById(order.memberId).select('phone name preferences').lean();
    const allowOrderNotif = member?.preferences?.orderNotif !== false;
    const phone = member?.phone || order.customerPhone;
    if (allowOrderNotif && phone) {
      await sendOrderUpdateWhatsApp({
        phone,
        customerName: member?.name || order.customerName,
        ticketCode: order.ticketCode || '-',
        title,
        message,
      });
    }
  } catch {
    // Non-blocking WhatsApp notification
  }

  return notif;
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
    const updatedUser = await User.findOneAndUpdate(
      { _id: claimed.memberId },
      { $inc: { points: earned } },
      { new: true }
    );
    if (updatedUser) {
      await PointLog.create({
        userId: updatedUser._id,
        orderId: claimed._id,
        type: 'earn',
        delta: earned,
        balanceAfter: updatedUser.points || earned,
        description: `Poin dari pesanan ${claimed.ticketCode}`,
      });
    }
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

  if (role === 'admin' || role === 'superadmin') {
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
