import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { createAuthRouter } from '../routes/auth.js';
import { createPaymentsRouter, createWebhookRouter } from '../routes/payments.js';
import { servicesRouter } from '../routes/services.js';
import { vouchersRouter } from '../routes/vouchers.js';
import { ordersRouter } from '../routes/orders.js';
import { usersRouter } from '../routes/users.js';
import { User } from '../models/User.js';
import { Voucher } from '../models/Voucher.js';
import { Order } from '../models/Order.js';
import { Service } from '../models/Service.js';
import { Notification } from '../models/Notification.js';
import { seedDatabase } from '../seed/seed.js';
import { startTestDB, stopTestDB, clearTestDB } from './testHelper.js';

let app;
let lastChargePayload = null;

function makeMockMidtrans() {
  return async (url, options = {}) => {
    if (String(url).includes('/v2/charge') && options.body) {
      lastChargePayload = JSON.parse(options.body);
    }
    return {
      ok: true,
      json: async () => ({
        status_code: '201',
        transaction_id: `tx-${Date.now()}`,
        transaction_status: 'pending',
        expiry_time: '2026-12-31 23:59:59 +0700',
        actions: [{ name: 'generate-qr-code', url: 'https://api.sandbox.midtrans.com/qr.png' }],
      }),
    };
  };
}

async function loginAs(identifier, password = 'LaundryKu2026!') {
  const res = await request(app).post('/api/auth/login').send({ identifier, password });
  return res.body.data?.token;
}

beforeAll(async () => {
  await startTestDB();
  process.env.JWT_SECRET = 'test-secret-key-audit-round-4';
  process.env.MIDTRANS_SERVER_KEY = 'SB-Mid-server-TESTKEY';
  process.env.MIDTRANS_IS_PRODUCTION = 'false';

  app = createApp({
    auth: createAuthRouter({ mailSender: async () => ({ sent: true }) }),
    services: servicesRouter,
    vouchers: vouchersRouter,
    orders: ordersRouter,
    payments: createPaymentsRouter({ httpClient: makeMockMidtrans() }),
    webhooks: createWebhookRouter(),
    users: usersRouter,
  });
});

afterAll(async () => {
  await stopTestDB();
});

beforeEach(async () => {
  lastChargePayload = null;
  await clearTestDB();
  await seedDatabase();
});

describe('Audit Round 4: Superadmin Edit/Reset, Member Vouchers & Payment Expiry', () => {
  test('#1 & #2: Superadmin can edit Admin email/password/2FA; normal Admin blocked from touching Admin', async () => {
    const superToken = await loginAs('superadmin@laundryku.id');
    const adminToken = await loginAs('admin@laundryku.id');
    const adminUser = await User.findOne({ email: 'admin@laundryku.id' });

    // Create second admin as superadmin
    const createdRes = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        name: 'Admin Kedua',
        email: 'admin2@laundryku.id',
        phone: '081122009999',
        password: 'PasswordBaru123',
        role: 'admin',
      });
    expect(createdRes.status).toBe(201);
    const admin2Id = createdRes.body.data._id;

    // Normal admin CANNOT edit or delete another admin
    const blockedEdit = await request(app)
      .put(`/api/users/${admin2Id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ password: 'HackedPassword1' });
    expect(blockedEdit.status).toBe(403);

    const blockedDelete = await request(app)
      .delete(`/api/users/${admin2Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(blockedDelete.status).toBe(403);

    // Superadmin resets Admin's forgotten password & unlocks & resets 2FA
    await User.updateOne(
      { _id: adminUser._id },
      { $set: { failedLoginAttempts: 5, lockUntil: new Date(Date.now() + 600000), twoFactorEnabled: true, twoFactorMethod: 'email' } }
    );

    const resetRes = await request(app)
      .put(`/api/users/${adminUser._id}`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        name: 'Admin LaundryKu Updated',
        password: 'NewAdminPass2026',
        resetTwoFactor: true,
      });
    expect(resetRes.status).toBe(200);
    expect(resetRes.body.data.isLocked).toBe(false);
    expect(resetRes.body.data.twoFactor.enabled).toBe(false);

    // Old Admin token is immediately invalidated (401)
    const staleMe = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${adminToken}`);
    expect(staleMe.status).toBe(401);

    // Admin can immediately login with new password reset by Superadmin
    const freshLogin = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'admin@laundryku.id', password: 'NewAdminPass2026' });
    expect(freshLogin.status).toBe(200);
    expect(freshLogin.body.data.token).toBeTruthy();
  });

  test('#3: GET /api/vouchers excludes exhausted vouchers and exposes remainingQuota & expiresAt', async () => {
    const memberToken = await loginAs('member@laundryku.id');
    const member = await User.findOne({ email: 'member@laundryku.id' });

    // Create one exhausted voucher & one active personal voucher
    await Voucher.create({
      code: 'HABIS00',
      title: 'Sudah Habis Kuota',
      discountType: 'fixed',
      discountValue: 5000,
      minOrder: 10000,
      quota: 5,
      usedCount: 5,
      expiresAt: new Date(Date.now() + 10 * 86400000),
      isActive: true,
    });
    await Voucher.create({
      code: 'PRIBADI10K',
      title: 'Voucher Poin Pribadi',
      discountType: 'fixed',
      discountValue: 10000,
      minOrder: 20000,
      quota: 1,
      usedCount: 0,
      ownerId: member._id,
      expiresAt: new Date(Date.now() + 3 * 86400000),
      isActive: true,
    });

    const res = await request(app).get('/api/vouchers').set('Authorization', `Bearer ${memberToken}`);
    expect(res.status).toBe(200);
    const codes = res.body.data.map((v) => v.code);
    expect(codes).not.toContain('HABIS00');
    expect(codes[0]).toBe('PRIBADI10K');
    expect(res.body.data[0].remainingQuota).toBe(1);
    expect(res.body.data[0].isPersonal).toBe(true);
    expect(res.body.data[0].expiresAt).toBeTruthy();
  });

  test('#4: Charge sends custom_expiry and overdue menunggu_pembayaran auto-expires to kadaluarsa', async () => {
    const memberToken = await loginAs('member@laundryku.id');
    const svc = await Service.findOne({ isActive: true });

    const createRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        items: [{ serviceId: svc._id, qty: 2 }],
        pickupType: 'dropoff',
        deliveryType: 'self_pickup',
      });
    expect(createRes.status).toBe(201);
    const orderId = createRes.body.data._id;

    // Charge QRIS -> verify custom_expiry sent (15 minutes)
    const payRes = await request(app)
      .post(`/api/payments/orders/${orderId}/pay`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ channel: 'qris' });
    expect(payRes.status).toBe(200);
    expect(lastChargePayload.custom_expiry).toEqual({ expiry_duration: 15, unit: 'minute' });
    expect(payRes.body.data.payment.expiredAt).toBeTruthy();

    // Simulate time passing beyond expiredAt
    await Order.updateOne(
      { _id: orderId },
      { $set: { 'payment.expiredAt': new Date(Date.now() - 60000) } }
    );

    // Fetching order detail automatically marks it kadaluarsa + notifies member
    const detailRes = await request(app)
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.paymentStatus).toBe('kadaluarsa');
    expect(detailRes.body.data.statusHistory.some((h) => h.label === 'Pembayaran Kedaluwarsa')).toBe(true);

    const notif = await Notification.findOne({ orderId, title: /Kedaluwarsa/i });
    expect(notif).toBeTruthy();
  });
});
