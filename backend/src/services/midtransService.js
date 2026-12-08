import crypto from 'node:crypto';
import { Order } from '../models/Order.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { AppError } from '../middleware/errorHandler.js';
import { awardLoyaltyPointsOnce, safeNotifyMember } from './orderService.js';

export const PAYMENT_CHANNELS = [
  {
    id: 'qris',
    category: 'qris',
    label: 'QRIS (DANA, GoPay, OVO, ShopeePay, M-Banking)',
    shortLabel: 'QRIS Instan',
    feeType: 'percent_min',
    feeRate: 0.007,
    feeMin: 500,
    feeNote: '0,7% (min Rp 500)',
    badge: 'Instan · Semua E-Wallet',
    supportedApps: ['DANA', 'GoPay', 'OVO', 'ShopeePay', 'BCA', 'BRI', 'Mandiri'],
    instructions: [
      'Buka aplikasi DANA, GoPay, OVO, ShopeePay, atau Mobile Banking Anda.',
      'Pilih menu Scan / Bayar QRIS lalu arahkan kamera ke kode QR di layar.',
      'Pastikan nama merchant LaundryKu dan total tagihan sudah sesuai, lalu masukkan PIN.',
      'Status pembayaran otomatis menjadi Lunas dalam beberapa detik.',
    ],
  },
  {
    id: 'gopay',
    category: 'ewallet',
    label: 'GoPay',
    shortLabel: 'GoPay',
    feeType: 'flat',
    feeFlat: 1500,
    feeNote: 'Rp 1.500',
    badge: 'E-Wallet',
    instructions: [
      'Klik tombol Bayar dengan GoPay atau pindai QR GoPay yang muncul.',
      'Konfirmasi pembayaran di aplikasi Gojek / GoPay Anda.',
      'Klik tombol Cek Status setelah pembayaran berhasil.',
    ],
  },
  {
    id: 'shopeepay',
    category: 'ewallet',
    label: 'ShopeePay',
    shortLabel: 'ShopeePay',
    feeType: 'flat',
    feeFlat: 1500,
    feeNote: 'Rp 1.500',
    badge: 'E-Wallet',
    instructions: [
      'Buka aplikasi Shopee dan pilih ShopeePay untuk menyelesaikan transaksi.',
      'Masukkan PIN ShopeePay Anda untuk mengonfirmasi tagihan.',
      'Kembali ke LaundryKu lalu tekan Cek Status.',
    ],
  },
  {
    id: 'va_bca',
    category: 'va',
    label: 'BCA Virtual Account',
    shortLabel: 'BCA VA',
    feeType: 'flat',
    feeFlat: 4000,
    feeNote: 'Rp 4.000',
    badge: 'Virtual Account',
    instructions: [
      'Buka aplikasi myBCA atau BCA mobile, lalu pilih menu m-Transfer > BCA Virtual Account.',
      'Salin dan tempel Nomor Virtual Account yang tertera pada Kartu Pembayaran.',
      'Periksa nama pelanggan dan nominal tagihan, lalu masukkan PIN m-BCA Anda.',
    ],
  },
  {
    id: 'va_mandiri',
    category: 'va',
    label: 'Mandiri Bill Payment',
    shortLabel: 'Mandiri VA',
    feeType: 'flat',
    feeFlat: 4000,
    feeNote: 'Rp 4.000',
    badge: 'Virtual Account',
    instructions: [
      'Buka aplikasi Livin’ by Mandiri, pilih menu Bayar > E-Commerce / Multipayment.',
      'Masukkan Kode Perusahaan (Biller Code) 70012 dan Kode Bayar (Bill Key).',
      'Konfirmasi nominal tagihan dan selesaikan dengan PIN Livin’ Anda.',
    ],
  },
  {
    id: 'va_bni',
    category: 'va',
    label: 'BNI Virtual Account',
    shortLabel: 'BNI VA',
    feeType: 'flat',
    feeFlat: 4000,
    feeNote: 'Rp 4.000',
    badge: 'Virtual Account',
    instructions: [
      'Buka wondr by BNI / BNI Mobile Banking, pilih Transfer > Virtual Account Billing.',
      'Tempel Nomor Virtual Account yang tertera, cek nominal, lalu konfirmasi.',
    ],
  },
  {
    id: 'va_bri',
    category: 'va',
    label: 'BRI Virtual Account (BRIVA)',
    shortLabel: 'BRI VA',
    feeType: 'flat',
    feeFlat: 4000,
    feeNote: 'Rp 4.000',
    badge: 'Virtual Account',
    instructions: [
      'Buka aplikasi BRImo, pilih menu BRIVA > Tambah Transaksi Baru.',
      'Tempel Nomor BRIVA, pastikan nominal cocok, lalu masukkan PIN BRImo.',
    ],
  },
  {
    id: 'va_permata',
    category: 'va',
    label: 'Permata Virtual Account',
    shortLabel: 'Permata VA',
    feeType: 'flat',
    feeFlat: 4000,
    feeNote: 'Rp 4.000',
    badge: 'Virtual Account',
    instructions: [
      'Buka PermataME / m-Banking lain, pilih Pembayaran Tagihan > Virtual Account.',
      'Masukkan Nomor Virtual Account Permata lalu konfirmasi pembayaran.',
    ],
  },
  {
    id: 'va_cimb',
    category: 'va',
    label: 'CIMB Niaga Virtual Account',
    shortLabel: 'CIMB VA',
    feeType: 'flat',
    feeFlat: 4000,
    feeNote: 'Rp 4.000',
    badge: 'Virtual Account',
    instructions: [
      'Buka OCTO Mobile, pilih Transfer > Transfer ke Bank CIMB Niaga > Virtual Account.',
      'Tempel Nomor Virtual Account dan selesaikan transaksi.',
    ],
  },
  {
    id: 'va_bsi',
    category: 'va',
    label: 'BSI Virtual Account',
    shortLabel: 'BSI VA',
    feeType: 'flat',
    feeFlat: 4000,
    feeNote: 'Rp 4.000',
    badge: 'Virtual Account',
    instructions: [
      'Buka BYOND by BSI / BSI Mobile, pilih menu Bayar > E-Commerce / Virtual Account.',
      'Masukkan Nomor Virtual Account BSI dan konfirmasi dengan PIN Anda.',
    ],
  },
  {
    id: 'alfamart',
    category: 'retail',
    label: 'Alfamart / Alfamidi',
    shortLabel: 'Alfamart',
    feeType: 'flat',
    feeFlat: 2500,
    feeNote: 'Rp 2.500',
    badge: 'Gerai Retail',
    instructions: [
      'Datangi kasir Alfamart / Alfamidi terdekat dan sampaikan ingin membayar tagihan Midtrans / LaundryKu.',
      'Tunjukkan Kode Pembayaran yang tertera kepada kasir.',
      'Bayar sesuai nominal dan simpan struk bukti pembayaran.',
    ],
  },
  {
    id: 'indomaret',
    category: 'retail',
    label: 'Indomaret',
    shortLabel: 'Indomaret',
    feeType: 'flat',
    feeFlat: 2500,
    feeNote: 'Rp 2.500',
    badge: 'Gerai Retail',
    instructions: [
      'Datangi kasir Indomaret terdekat dan sebutkan pembayaran tagihan Midtrans / LaundryKu.',
      'Berikan Kode Pembayaran kepada kasir dan lunasi sesuai total.',
    ],
  },
  {
    id: 'akulaku',
    category: 'paylater',
    label: 'Akulaku PayLater',
    shortLabel: 'Akulaku',
    feeType: 'flat',
    feeFlat: 2000,
    feeNote: 'Rp 2.000',
    badge: 'Cicilan / PayLater',
    instructions: [
      'Klik tombol Lanjutkan ke Akulaku untuk memilih tenor pembayaran.',
      'Masuk ke akun Akulaku Anda dan konfirmasi pembayaran dengan kode OTP.',
    ],
  },
  {
    id: 'kredivo',
    category: 'paylater',
    label: 'Kredivo',
    shortLabel: 'Kredivo',
    feeType: 'flat',
    feeFlat: 2000,
    feeNote: 'Rp 2.000',
    badge: 'Cicilan / PayLater',
    instructions: [
      'Klik tombol Lanjutkan ke Kredivo, pilih bayar dalam 30 hari atau cicilan.',
      'Konfirmasi transaksi di halaman Kredivo.',
    ],
  },
];

export const COD_OPTION = {
  id: 'cod',
  category: 'cod',
  label: 'Bayar di Tempat (COD / Tunai)',
  shortLabel: 'COD / Tunai',
  feeType: 'flat',
  feeFlat: 0,
  feeNote: 'Gratis',
  expiryMinutes: 0,
  expiryLabel: 'Bayar saat antar / ambil',
  badge: 'Tanpa Biaya Admin',
  instructions: [
    'Bayar tunai langsung ke kurir LaundryKu saat pengantaran atau di kasir outlet.',
    'Kurir atau staf akan mengonfirmasi status Lunas secara langsung di aplikasi.',
  ],
};

for (const ch of PAYMENT_CHANNELS) {
  const fast = ch.id === 'qris' || ch.id === 'gopay' || ch.id === 'shopeepay';
  ch.expiryMinutes = fast ? 15 : 24 * 60;
  ch.expiryLabel = fast ? 'Batas bayar 15 menit' : 'Batas bayar 24 jam';
}

export function getChannelMeta(channelId) {
  if (channelId === 'cod' || channelId === 'cash') return COD_OPTION;
  return PAYMENT_CHANNELS.find((c) => c.id === channelId) || null;
}

export function calculatePaymentFee(channelId, baseAmount) {
  const base = Math.max(0, Number(baseAmount || 0));
  if (channelId === 'cod' || channelId === 'cash') return 0;
  if (channelId === 'qris') {
    return Math.max(500, Math.round(base * 0.007));
  }
  if (channelId === 'gopay' || channelId === 'shopeepay') return 1500;
  if (channelId.startsWith('va_')) return 4000;
  if (channelId === 'alfamart' || channelId === 'indomaret') return 2500;
  if (channelId === 'akulaku' || channelId === 'kredivo') return 2000;
  return 0;
}

export function getSimulatorUrl(channelId) {
  const map = {
    qris: 'https://simulator.sandbox.midtrans.com/v2/qris/index',
    gopay: 'https://simulator.sandbox.midtrans.com/v2/qris/index',
    shopeepay: 'https://simulator.sandbox.midtrans.com/v2/qris/index',
    va_bca: 'https://simulator.sandbox.midtrans.com/bca/va/index',
    va_mandiri: 'https://simulator.sandbox.midtrans.com/mandiri/bill/index',
    va_bni: 'https://simulator.sandbox.midtrans.com/bni/va/index',
    va_bri: 'https://simulator.sandbox.midtrans.com/bri/va/index',
    va_permata: 'https://simulator.sandbox.midtrans.com/permata/va/index',
    va_cimb: 'https://simulator.sandbox.midtrans.com/cimb/va/index',
    va_bsi: 'https://simulator.sandbox.midtrans.com/bsi/va/index',
    alfamart: 'https://simulator.sandbox.midtrans.com/alfamart/index',
    indomaret: 'https://simulator.sandbox.midtrans.com/indomaret/index',
    akulaku: 'https://simulator.sandbox.midtrans.com/akulaku/ui/index',
    kredivo: 'https://simulator.sandbox.midtrans.com/kredivo/index',
  };
  return map[channelId] || 'https://simulator.sandbox.midtrans.com/';
}

function getMidtransConfig() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
  const isProd = String(process.env.MIDTRANS_IS_PRODUCTION || 'false') === 'true';
  const baseUrl = isProd ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';
  return { serverKey, isProd, baseUrl };
}

function parseMidtransExpiry(expiryTimeStr, fallbackMs) {
  if (expiryTimeStr) {
    const normalized = String(expiryTimeStr).trim().replace(' ', 'T');
    const parsed = new Date(normalized);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(Date.now() + fallbackMs);
}

function buildMidtransPayload(order, channelId, midtransOrderId, grossAmount) {
  const isFast = channelId === 'qris' || channelId === 'gopay' || channelId === 'shopeepay';
  const basePayload = {
    transaction_details: {
      order_id: midtransOrderId,
      gross_amount: grossAmount,
    },
    custom_expiry: {
      expiry_duration: isFast ? 15 : 24,
      unit: isFast ? 'minute' : 'hour',
    },
    customer_details: {
      first_name: order.customerName,
      email: order.customerEmail || 'pelanggan@laundryku.id',
      phone: order.customerPhone || '081200000000',
    },
  };

  if (channelId === 'qris') {
    return { ...basePayload, payment_type: 'qris', qris: { acquirer: 'gopay' } };
  }
  if (channelId === 'gopay') {
    return { ...basePayload, payment_type: 'gopay', gopay: { enable_callback: false } };
  }
  if (channelId === 'shopeepay') {
    return {
      ...basePayload,
      payment_type: 'shopeepay',
      shopeepay: { callback_url: process.env.FRONTEND_URL || 'https://laundryku-web.vercel.app' },
    };
  }
  if (channelId === 'va_mandiri') {
    return {
      ...basePayload,
      payment_type: 'echannel',
      echannel: { bill_info1: 'LaundryKu:', bill_info2: order.ticketCode },
    };
  }
  if (channelId === 'va_permata') {
    return { ...basePayload, payment_type: 'permata' };
  }
  if (channelId.startsWith('va_')) {
    const bank = channelId.replace('va_', '');
    return {
      ...basePayload,
      payment_type: 'bank_transfer',
      bank_transfer: { bank },
    };
  }
  if (channelId === 'alfamart' || channelId === 'indomaret') {
    return {
      ...basePayload,
      payment_type: 'cstore',
      cstore: { store: channelId, message: `LaundryKu ${order.ticketCode}` },
    };
  }
  if (channelId === 'akulaku') {
    return { ...basePayload, payment_type: 'akulaku' };
  }
  if (channelId === 'kredivo') {
    return {
      ...basePayload,
      payment_type: 'kredivo',
      item_details: [
        {
          id: order.ticketCode,
          price: grossAmount,
          quantity: 1,
          name: `LaundryKu ${order.ticketCode}`.slice(0, 50),
        },
      ],
    };
  }

  throw new AppError('Metode pembayaran yang dipilih tidak didukung.', 400);
}

export function verifyMidtransSignature({ order_id, status_code, gross_amount, signature_key }) {
  const { serverKey } = getMidtransConfig();
  if (!serverKey || !signature_key) return false;
  const expected = crypto
    .createHash('sha512')
    .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
    .digest('hex');

  const a = Buffer.from(String(expected));
  const b = Buffer.from(String(signature_key));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function applyMidtransTransactionStatus(orderId, txStatus, extra = {}) {
  const normalized = String(txStatus || '').toLowerCase();

  if (normalized === 'settlement' || normalized === 'capture') {
    const updated = await Order.findOneAndUpdate(
      { _id: orderId, paymentStatus: { $ne: 'lunas' } },
      {
        $set: {
          paymentStatus: 'lunas',
          'payment.paidAt': extra.settlement_time ? new Date(extra.settlement_time) : new Date(),
        },
        $push: {
          statusHistory: {
            status: extra.currentStatus || 'antrean_cuci',
            label: 'Pembayaran Digital Lunas',
            actorName: 'Midtrans Payment Gateway',
            actorRole: 'system',
            note: 'Pembayaran digital terverifikasi otomatis oleh Midtrans.',
            at: new Date(),
          },
        },
      },
      { new: true }
    );

    const earned = await awardLoyaltyPointsOnce(orderId);
    if (updated) {
      await safeNotifyMember({
        order: updated,
        title: `Pembayaran ${updated.ticketCode} Lunas`,
        message:
          earned > 0
            ? `Pembayaran digital berhasil diverifikasi. Anda memperoleh +${earned} poin loyalitas!`
            : 'Pembayaran digital Anda telah berhasil diverifikasi.',
      });
    }
    return Order.findById(orderId);
  }

  if (normalized === 'expire') {
    const expired = await Order.findOneAndUpdate(
      { _id: orderId, paymentStatus: { $nin: ['lunas', 'kadaluarsa'] } },
      {
        $set: { paymentStatus: 'kadaluarsa' },
        $push: {
          statusHistory: {
            status: extra.currentStatus || 'menunggu_jemput',
            label: 'Pembayaran Kedaluwarsa',
            actorName: 'Sistem LaundryKu',
            actorRole: 'system',
            note: 'Batas waktu pembayaran digital telah habis. Silakan buat tagihan baru atau pilih metode bayar lain.',
            at: new Date(),
          },
        },
      },
      { new: true }
    );
    if (expired) {
      await safeNotifyMember({
        order: expired,
        title: `Tagihan ${expired.ticketCode} Kedaluwarsa`,
        message: 'Batas waktu pembayaran telah lewat. Buka detail pesanan untuk membuat kode pembayaran baru atau pindah ke COD.',
      });
    }
    return Order.findById(orderId);
  }

  if (normalized === 'cancel' || normalized === 'deny' || normalized === 'failure') {
    return Order.findOneAndUpdate(
      { _id: orderId, paymentStatus: { $ne: 'lunas' } },
      { $set: { paymentStatus: 'gagal' } },
      { new: true }
    );
  }

  return Order.findById(orderId);
}

const MIDTRANS_TIMEOUT_MS = 12000;

async function fetchMidtrans(httpClient, url, options = {}) {
  const signal = options.signal || (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(MIDTRANS_TIMEOUT_MS) : undefined);
  try {
    return await httpClient(url, signal ? { ...options, signal } : options);
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw new AppError('Server pembayaran sedang lambat. Silakan coba beberapa saat lagi.', 504);
    }
    throw err;
  }
}

export async function chargeOrder({ order, channel, actor, httpClient = fetch }) {
  if (order.paymentStatus === 'lunas') {
    throw new AppError('Pesanan ini sudah lunas.', 400);
  }
  if (order.status === 'dibatalkan') {
    throw new AppError('Pesanan yang dibatalkan tidak dapat dibayar.', 400);
  }

  const meta = getChannelMeta(channel);
  if (!meta) {
    throw new AppError('Kanal pembayaran tidak dikenali.', 400);
  }

  const paymentFee = calculatePaymentFee(channel, order.totalAmount);
  const grandTotal = order.totalAmount + paymentFee;

  if (channel === 'cod' || channel === 'cash') {
    const updatedCod = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: { $ne: 'lunas' }, status: { $ne: 'dibatalkan' } },
      {
        $set: {
          paymentFee: 0,
          grandTotal: order.totalAmount,
          paymentStatus: 'belum_bayar',
          payment: {
            method: 'cod',
            channel: 'cod',
            channelLabel: COD_OPTION.label,
            midtransOrderId: null,
            transactionId: null,
            qrUrl: null,
            qrString: null,
            vaNumber: null,
            billerCode: null,
            billKey: null,
            paymentCode: null,
            redirectUrl: null,
            simulatorUrl: null,
            grossAmount: order.totalAmount,
            paidAt: null,
            expiredAt: null,
          },
        },
      },
      { new: true }
    );
    if (!updatedCod) {
      throw new AppError('Pesanan sudah lunas atau dibatalkan.', 400);
    }
    return updatedCod;
  }

  const { serverKey, isProd, baseUrl } = getMidtransConfig();
  if (!serverKey) {
    throw new AppError('MIDTRANS_SERVER_KEY belum dikonfigurasi di server.', 500);
  }

  const previousMidtransId = order.payment?.midtransOrderId || null;
  const midtransOrderId = `${order.ticketCode}-${Date.now().toString(36).toUpperCase()}`;
  const payload = buildMidtransPayload(order, channel, midtransOrderId, grandTotal);
  const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;

  if (previousMidtransId && previousMidtransId !== midtransOrderId) {
    // Best-effort cancel previous pending charge so customer cannot accidentally pay stale QR/VA
    await fetchMidtrans(httpClient, `${baseUrl}/v2/${previousMidtransId}/cancel`, {
      method: 'POST',
      headers: { Accept: 'application/json', Authorization: authHeader },
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined,
    }).catch(() => {});
  }

  const response = await fetchMidtrans(httpClient, `${baseUrl}/v2/charge`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: authHeader,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok || (data.status_code && !['200', '201'].includes(String(data.status_code)))) {
    throw new AppError(
      data.status_message || 'Gagal membuat transaksi ke Midtrans. Silakan pilih metode lain.',
      502
    );
  }

  const actions = Array.isArray(data.actions) ? data.actions : [];
  const qrAction = actions.find((a) => a.name === 'generate-qr-code' || a.name === 'generate-qr-code-v2');
  const redirectAction = actions.find(
    (a) => a.name === 'deeplink-redirect' || a.name === 'redirect' || a.name === 'desktop-web-checkout-url'
  );

  const vaNumber =
    data.permata_va_number ||
    (Array.isArray(data.va_numbers) && data.va_numbers[0]?.va_number) ||
    null;

  const ttlMs = channel === 'qris' || channel === 'gopay' || channel === 'shopeepay' ? 15 * 60000 : 24 * 3600000;

  const trackedIds = previousMidtransId ? [previousMidtransId, midtransOrderId] : [midtransOrderId];

  // Atomic update prevents an in-flight /v2/charge from overwriting a settled (lunas) webhook
  const updatedOrder = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: { $ne: 'lunas' }, status: { $ne: 'dibatalkan' } },
    {
      $set: {
        paymentFee,
        grandTotal,
        paymentStatus: 'menunggu_pembayaran',
        payment: {
          method: payload.payment_type,
          channel,
          channelLabel: meta.label,
          midtransOrderId,
          transactionId: data.transaction_id || null,
          qrUrl: qrAction?.url || null,
          qrString: data.qr_string || null,
          vaNumber,
          billerCode: data.biller_code || null,
          billKey: data.bill_key || null,
          paymentCode: data.payment_code || null,
          redirectUrl: data.redirect_url || redirectAction?.url || null,
          simulatorUrl: isProd ? null : getSimulatorUrl(channel),
          grossAmount: grandTotal,
          paidAt: null,
          expiredAt: parseMidtransExpiry(data.expiry_time, ttlMs),
        },
      },
      $addToSet: {
        paymentHistoryIds: { $each: trackedIds },
      },
    },
    { new: true }
  );

  if (!updatedOrder) {
    const latest = await Order.findById(order._id);
    if (latest?.paymentStatus === 'lunas') {
      return latest;
    }
    throw new AppError('Pesanan sudah dibatalkan dan tidak dapat dibayar.', 400);
  }

  if (actor) {
    await ActivityLog.create({
      actorId: actor._id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'payment.charge',
      targetType: 'Order',
      targetId: String(updatedOrder._id),
      summary: `Membuat tagihan ${meta.shortLabel} untuk ${updatedOrder.ticketCode} (Rp ${grandTotal.toLocaleString('id-ID')})`,
    });
  }

  return updatedOrder;
}

export async function syncPaymentStatus({ order, httpClient = fetch }) {
  if (!order.payment?.midtransOrderId) {
    return order;
  }
  const { serverKey, baseUrl } = getMidtransConfig();
  if (!serverKey) {
    throw new AppError('MIDTRANS_SERVER_KEY belum dikonfigurasi.', 500);
  }

  const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;
  const response = await fetchMidtrans(httpClient, `${baseUrl}/v2/${order.payment.midtransOrderId}/status`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: authHeader,
    },
  });

  const data = await response.json();
  if (data.transaction_status) {
    const tx = String(data.transaction_status).toLowerCase();
    if (tx === 'pending' && order.payment?.expiredAt && new Date(order.payment.expiredAt) <= new Date()) {
      return applyMidtransTransactionStatus(order._id, 'expire', { currentStatus: order.status });
    }
    return applyMidtransTransactionStatus(order._id, data.transaction_status, {
      settlement_time: data.settlement_time,
      currentStatus: order.status,
    });
  }

  return order;
}

export async function expireOverdueOrders(scopeFilter = {}) {
  const now = new Date();
  const overdue = await Order.find({
    ...scopeFilter,
    paymentStatus: 'menunggu_pembayaran',
    status: { $ne: 'dibatalkan' },
    'payment.expiredAt': { $ne: null, $lte: now },
  })
    .select('_id status')
    .limit(50)
    .lean();

  if (overdue.length === 0) return 0;

  await Promise.all(
    overdue.map((item) =>
      applyMidtransTransactionStatus(item._id, 'expire', { currentStatus: item.status }).catch(() => null)
    )
  );
  return overdue.length;
}
