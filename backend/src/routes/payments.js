import express from 'express';
import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { requireAuth } from '../middleware/auth.js';
import {
  PAYMENT_CHANNELS,
  COD_OPTION,
  chargeOrder,
  syncPaymentStatus,
  verifyMidtransSignature,
  applyMidtransTransactionStatus,
} from '../services/midtransService.js';

async function loadOrderForPayment(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ sukses: false, pesan: 'ID pesanan tidak valid.' });
    return null;
  }
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404).json({ sukses: false, pesan: 'Pesanan tidak ditemukan.' });
    return null;
  }
  if (req.user.role === 'kurir') {
    res.status(403).json({ sukses: false, pesan: 'Kurir tidak memiliki izin untuk membuat tagihan digital.' });
    return null;
  }
  if (req.user.role === 'member' && String(order.memberId) !== String(req.user._id)) {
    res.status(403).json({ sukses: false, pesan: 'Anda tidak berhak mengakses pembayaran pesanan ini.' });
    return null;
  }
  return order;
}

export function createPaymentsRouter({ httpClient = fetch } = {}) {
  const router = express.Router();

  router.get('/channels', (_req, res) => {
    return res.json({
      sukses: true,
      jumlah: PAYMENT_CHANNELS.length,
      data: {
        channels: PAYMENT_CHANNELS,
        cod: COD_OPTION,
        isSandbox: String(process.env.MIDTRANS_IS_PRODUCTION || 'false') !== 'true',
      },
      pesan: 'Daftar kanal pembayaran berhasil dimuat.',
    });
  });

  const handlePay = async (req, res, next) => {
    try {
      const order = await loadOrderForPayment(req, res);
      if (!order) return;
      const channel = String(req.body?.channel || 'qris').trim().toLowerCase();
      const updated = await chargeOrder({ order, channel, actor: req.user, httpClient });
      return res.json({
        sukses: true,
        data: updated,
        pesan:
          channel === 'cod'
            ? 'Metode pembayaran Bayar di Tempat (COD) berhasil dipilih.'
            : 'Instruksi pembayaran digital berhasil dibuat.',
      });
    } catch (err) {
      next(err);
    }
  };

  const handleSync = async (req, res, next) => {
    try {
      const order = await loadOrderForPayment(req, res);
      if (!order) return;
      const updated = await syncPaymentStatus({ order, httpClient });
      return res.json({
        sukses: true,
        data: updated,
        pesan:
          updated.paymentStatus === 'lunas'
            ? 'Pembayaran Anda telah terkonfirmasi Lunas!'
            : 'Status pembayaran berhasil diperbarui.',
      });
    } catch (err) {
      next(err);
    }
  };

  router.post('/orders/:id/pay', requireAuth, handlePay);
  router.post('/orders/:id/sync', requireAuth, handleSync);
  router.post('/:id/pay', requireAuth, handlePay);
  router.post('/:id/pay/sync', requireAuth, handleSync);
  router.post('/:id/sync', requireAuth, handleSync);

  return router;
}

export function createWebhookRouter() {
  const router = express.Router();

  router.post('/midtrans', async (req, res, next) => {
    try {
      const { order_id, status_code, gross_amount, signature_key, transaction_status, settlement_time } =
        req.body || {};

      if (!verifyMidtransSignature({ order_id, status_code, gross_amount, signature_key })) {
        return res.status(403).json({
          sukses: false,
          pesan: 'Tanda tangan webhook Midtrans tidak valid.',
        });
      }

      if (String(order_id || '').startsWith('payment_notif_test_')) {
        return res.json({
          sukses: true,
          pesan: 'Test notification webhook Midtrans diterima dengan baik.',
        });
      }

      const order = await Order.findOne({
        $or: [{ 'payment.midtransOrderId': order_id }, { paymentHistoryIds: order_id }],
      });
      if (!order) {
        return res.json({
          sukses: true,
          pesan: 'Notifikasi diterima (transaksi tidak ditemukan di database).',
        });
      }

      await applyMidtransTransactionStatus(order._id, transaction_status, {
        settlement_time,
        currentStatus: order.status,
      });

      return res.json({
        sukses: true,
        pesan: 'Webhook Midtrans berhasil diproses.',
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export const paymentsRouter = createPaymentsRouter();
export const webhookRouter = createWebhookRouter();
