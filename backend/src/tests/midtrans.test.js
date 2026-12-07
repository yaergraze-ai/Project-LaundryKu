import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import crypto from 'node:crypto';
import request from 'supertest';
import { startTestDB, clearTestDB, stopTestDB } from './testHelper.js';
import { createApp } from '../app.js';
import { createAuthRouter } from '../routes/auth.js';
import { ordersRouter } from '../routes/orders.js';
import { createPaymentsRouter, createWebhookRouter } from '../routes/payments.js';
import { calculatePaymentFee } from '../services/midtransService.js';
import { seedDatabase } from '../seed/seed.js';
import { Service } from '../models/Service.js';
import { User } from '../models/User.js';

describe('Task 5: Midtrans Core API 14 Channels, Fees, Status Sync & Idempotent Webhook', () => {
  let app;
  let memberToken;
  let expressSvc;
  let lastMidtransPayload;

  const mockMidtransHttp = async (url, options) => {
    if (url.endsWith('/v2/charge')) {
      const body = JSON.parse(options.body);
      lastMidtransPayload = body;
      const oid = body.transaction_details.order_id;
      const amt = String(body.transaction_details.gross_amount);
      if (body.payment_type === 'qris') {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            status_code: '201',
            transaction_id: 'tx-qris-1',
            order_id: oid,
            gross_amount: amt,
            transaction_status: 'pending',
            qr_string: '00020101021226620014ID.CO.LAUNDRYKU.MOCK',
            actions: [{ name: 'generate-qr-code', url: 'https://api.sandbox.midtrans.com/v2/qris/tx-qris-1/qr-code' }],
          }),
        };
      }
      if (body.payment_type === 'bank_transfer' && body.bank_transfer?.bank === 'bca') {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            status_code: '201',
            transaction_id: 'tx-bca-1',
            order_id: oid,
            gross_amount: amt,
            transaction_status: 'pending',
            va_numbers: [{ bank: 'bca', va_number: '70101081299014421' }],
          }),
        };
      }
      if (body.payment_type === 'echannel') {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            status_code: '201',
            transaction_id: 'tx-mandiri-1',
            order_id: oid,
            gross_amount: amt,
            transaction_status: 'pending',
            biller_code: '70012',
            bill_key: '9988776655',
          }),
        };
      }
      return {
        ok: true,
        status: 201,
        json: async () => ({
          status_code: '201',
          transaction_id: 'tx-retail-1',
          order_id: oid,
          gross_amount: amt,
          transaction_status: 'pending',
          payment_code: '880012345678',
        }),
      };
    }

    // Status check endpoint
    return {
      ok: true,
      status: 200,
      json: async () => ({
        status_code: '200',
        transaction_status: 'settlement',
        settlement_time: new Date().toISOString(),
      }),
    };
  };

  beforeAll(async () => {
    await startTestDB();
    app = createApp({
      auth: createAuthRouter(),
      orders: ordersRouter,
      payments: createPaymentsRouter({ httpClient: mockMidtransHttp }),
      webhooks: createWebhookRouter(),
    });
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedDatabase();
    lastMidtransPayload = null;
    const m = await request(app).post('/api/auth/login').send({
      identifier: 'member@laundryku.id',
      password: 'LaundryKu2026!',
    });
    memberToken = m.body.data.token;
    expressSvc = await Service.findOne({ code: 'EXP-6H' });
  });

  afterAll(async () => {
    await stopTestDB();
  });

  test('GET /api/payments/channels exposes 14 Midtrans channels + COD with industry fee schedule', async () => {
    const res = await request(app).get('/api/payments/channels');
    expect(res.status).toBe(200);
    expect(res.body.data.channels.length).toBe(14);
    expect(calculatePaymentFee('qris', 50000)).toBe(500);
    expect(calculatePaymentFee('va_bca', 50000)).toBe(4000);
    expect(calculatePaymentFee('alfamart', 50000)).toBe(2500);
    expect(calculatePaymentFee('cod', 50000)).toBe(0);
  });

  test('Charging BCA VA & QRIS adds transparent paymentFee to grandTotal & Midtrans gross_amount', async () => {
    const ord = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        items: [{ serviceId: expressSvc._id, qty: 5 }], // 60,000 -> gratis ongkir
        pickupType: 'pickup_courier',
        deliveryType: 'deliver_courier',
        pickupAddress: 'Jl. Kesambi 18',
      });
    const orderId = ord.body.data._id;

    // Charge BCA VA (+Rp4.000 fee -> grandTotal 64,000)
    const bca = await request(app)
      .post(`/api/payments/orders/${orderId}/pay`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ channel: 'va_bca' });
    expect(bca.status).toBe(200);
    expect(bca.body.data.paymentFee).toBe(4000);
    expect(bca.body.data.grandTotal).toBe(64000);
    expect(bca.body.data.payment.vaNumber).toBe('70101081299014421');
    expect(lastMidtransPayload.transaction_details.gross_amount).toBe(64000);

    // Switch channel to QRIS (+Rp500 fee -> grandTotal 60,500)
    const qris = await request(app)
      .post(`/api/payments/orders/${orderId}/pay`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ channel: 'qris' });
    expect(qris.status).toBe(200);
    expect(qris.body.data.paymentFee).toBe(500);
    expect(qris.body.data.grandTotal).toBe(60500);
    expect(qris.body.data.payment.qrUrl).toContain('/qr-code');
  });

  test('Review Focus #2: Webhook SHA-512 verification & concurrent sync award loyalty points EXACTLY ONCE', async () => {
    const ord = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        items: [{ serviceId: expressSvc._id, qty: 5 }],
        pickupType: 'pickup_courier',
        deliveryType: 'deliver_courier',
        pickupAddress: 'Jl. Kesambi 18',
      });
    const orderId = ord.body.data._id;

    const charged = await request(app)
      .post(`/api/payments/orders/${orderId}/pay`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ channel: 'va_bca' });
    const midtransOrderId = charged.body.data.payment.midtransOrderId;
    const grossAmount = '64000.00';

    // Reject invalid signature
    const badSig = await request(app).post('/api/webhooks/midtrans').send({
      order_id: midtransOrderId,
      status_code: '200',
      gross_amount: grossAmount,
      signature_key: 'invalid',
      transaction_status: 'settlement',
    });
    expect(badSig.status).toBe(403);

    // Valid test ping returns 200
    const testPingSig = crypto
      .createHash('sha512')
      .update(`payment_notif_test_1234520010000.00${process.env.MIDTRANS_SERVER_KEY}`)
      .digest('hex');
    const ping = await request(app).post('/api/webhooks/midtrans').send({
      order_id: 'payment_notif_test_12345',
      status_code: '200',
      gross_amount: '10000.00',
      signature_key: testPingSig,
      transaction_status: 'settlement',
    });
    expect(ping.status).toBe(200);

    // Concurrent webhook + manual sync
    const memberBefore = await User.findOne({ email: 'member@laundryku.id' });
    const validSig = crypto
      .createHash('sha512')
      .update(`${midtransOrderId}200${grossAmount}${process.env.MIDTRANS_SERVER_KEY}`)
      .digest('hex');

    const [whRes, syncRes] = await Promise.all([
      request(app).post('/api/webhooks/midtrans').send({
        order_id: midtransOrderId,
        status_code: '200',
        gross_amount: grossAmount,
        signature_key: validSig,
        transaction_status: 'settlement',
      }),
      request(app)
        .post(`/api/payments/orders/${orderId}/sync`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({}),
    ]);

    expect(whRes.status).toBe(200);
    expect(syncRes.status).toBe(200);

    const memberAfter = await User.findOne({ email: 'member@laundryku.id' });
    // 60,000 totalAmount => +60 points awarded EXACTLY ONCE!
    expect(memberAfter.points).toBe(memberBefore.points + 60);
  });
});
