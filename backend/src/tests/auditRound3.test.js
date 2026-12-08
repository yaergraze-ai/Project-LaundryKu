import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import { createApp } from '../app.js';
import { createAuthRouter } from '../routes/auth.js';
import { createPaymentsRouter, createWebhookRouter } from '../routes/payments.js';
import { servicesRouter } from '../routes/services.js';
import { vouchersRouter } from '../routes/vouchers.js';
import { ordersRouter } from '../routes/orders.js';
import { dashboardRouter } from '../routes/dashboard.js';
import { usersRouter } from '../routes/users.js';
import { notificationsRouter } from '../routes/notifications.js';
import { reviewsRouter } from '../routes/reviews.js';
import { chatRouter } from '../routes/chat.js';
import { inventoryRouter } from '../routes/inventory.js';
import { expensesRouter } from '../routes/expenses.js';
import { complaintsRouter } from '../routes/complaints.js';
import { pointsRouter } from '../routes/points.js';
import { outletsRouter } from '../routes/outlets.js';
import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { Service } from '../models/Service.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { Complaint } from '../models/Complaint.js';
import { computeTotpCode } from '../utils/security.js';
import { seedDatabase } from '../seed/seed.js';
import { startTestDB, stopTestDB, clearTestDB } from './testHelper.js';

let app;

function makeMockMidtrans() {
  return async (url) => {
    if (String(url).includes('/cancel')) {
      return { ok: true, json: async () => ({ status_code: '200', transaction_status: 'cancel' }) };
    }
    return {
      ok: true,
      json: async () => ({
        status_code: '201',
        transaction_id: `tx-${Date.now()}`,
        transaction_status: 'pending',
        actions: [{ name: 'generate-qr-code', url: 'https://api.sandbox.midtrans.com/qr.png' }],
        va_numbers: [{ bank: 'bca', va_number: '12345678901' }],
      }),
    };
  };
}

async function loginAs(identifier, password = 'LaundryKu2026!') {
  const res = await request(app).post('/api/auth/login').send({ identifier, password });
  return res.body.data.token;
}

beforeAll(async () => {
  await startTestDB();
  process.env.JWT_SECRET = 'test-secret-key-audit-round-3';
  process.env.MIDTRANS_SERVER_KEY = 'SB-Mid-server-TESTKEY';
  process.env.MIDTRANS_IS_PRODUCTION = 'false';

  const authRouter = createAuthRouter({
    verifyGoogleToken: async (tok) => ({
      sub: `google-${tok}`,
      email: tok,
      email_verified: true,
      name: 'Google Tester',
      picture: 'https://example.com/pic.png',
    }),
  });
  const paymentsRouter = createPaymentsRouter({ httpClient: makeMockMidtrans() });
  app = createApp({
    auth: authRouter,
    services: servicesRouter,
    vouchers: vouchersRouter,
    orders: ordersRouter,
    payments: paymentsRouter,
    webhooks: createWebhookRouter(),
    dashboard: dashboardRouter,
    users: usersRouter,
    notifications: notificationsRouter,
    reviews: reviewsRouter,
    chat: chatRouter,
    inventory: inventoryRouter,
    expenses: expensesRouter,
    complaints: complaintsRouter,
    points: pointsRouter,
    outlets: outletsRouter,
  });
});

afterAll(async () => {
  await stopTestDB();
});

beforeEach(async () => {
  await clearTestDB();
  await seedDatabase();
});

describe('Ponytail Audit Round 3 Regressions', () => {
  test('#1: Point-redeemed voucher is private to its owner and hidden from public / other members', async () => {
    const memberToken = await loginAs('member@laundryku.id');
    await User.updateOne({ email: 'member@laundryku.id' }, { $set: { points: 500 } });

    const redeem = await request(app)
      .post('/api/points/redeem')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ rewardId: 'reward-5k' });
    expect(redeem.status).toBe(201);
    const code = redeem.body.data.voucher.code;

    // Public list must NOT leak personal POIN- voucher
    const pubList = await request(app).get('/api/vouchers');
    expect(pubList.body.data.some((v) => v.code === code)).toBe(false);

    // Owner sees it in their list and can validate it
    const ownerList = await request(app).get('/api/vouchers').set('Authorization', `Bearer ${memberToken}`);
    expect(ownerList.body.data.some((v) => v.code === code)).toBe(true);

    // Another member cannot see OR validate OR use it
    await User.create({
      name: 'Member Kedua',
      email: 'member2@laundryku.id',
      passwordHash: (await User.findOne({ email: 'member@laundryku.id' })).passwordHash,
      role: 'member',
      emailVerifiedAt: new Date(),
    });
    const otherToken = await loginAs('member2@laundryku.id');
    const otherList = await request(app).get('/api/vouchers').set('Authorization', `Bearer ${otherToken}`);
    expect(otherList.body.data.some((v) => v.code === code)).toBe(false);

    const stealValidate = await request(app)
      .post('/api/vouchers/validate')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ code, subtotal: 30000 });
    expect(stealValidate.status).toBe(403);
  });

  test('#2 & #4: Google login enforces 2FA challenge AND 5 wrong TOTP codes lock 2FA in DB', async () => {
    const memberToken = await loginAs('member@laundryku.id');
    const setup = await request(app).post('/api/auth/2fa/totp/setup').set('Authorization', `Bearer ${memberToken}`);
    const secret = setup.body.data.secret;
    const validCode = computeTotpCode(secret);
    const enable = await request(app)
      .post('/api/auth/2fa/totp/enable')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ code: validCode });
    expect(enable.status).toBe(200);

    // Google login on 2FA-enabled account must return challenge, NOT JWT
    const gRes = await request(app).post('/api/auth/google').send({ idToken: 'member@laundryku.id' });
    expect(gRes.status).toBe(200);
    expect(gRes.body.requires2FA).toBe(true);
    expect(gRes.body.data.token).toBeUndefined();
    const challengeToken = gRes.body.data.challengeToken;

    // 5 wrong TOTP guesses trigger DB lockout (423)
    const wrongCode = validCode === '000000' ? '111111' : '000000';
    for (let i = 0; i < 4; i += 1) {
      const r = await request(app).post('/api/auth/verify-2fa').send({ challengeToken, code: wrongCode });
      expect(r.status).toBe(400);
    }
    const locked = await request(app).post('/api/auth/verify-2fa').send({ challengeToken, code: wrongCode });
    expect(locked.status).toBe(423);

    // Even valid code is blocked while locked
    const blockedValid = await request(app).post('/api/auth/verify-2fa').send({ challengeToken, code: validCode });
    expect(blockedValid.status).toBe(423);
  });

  test('#3: Switching Midtrans channel preserves previous midtransOrderId so late webhook still marks lunas', async () => {
    const memberToken = await loginAs('member@laundryku.id');
    const svc = await Service.findOne({ isActive: true });
    const created = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        items: [{ serviceId: String(svc._id), qty: 2 }],
        pickupType: 'dropoff',
        deliveryType: 'self_pickup',
      });
    const orderId = created.body.data._id;

    const first = await request(app)
      .post(`/api/payments/orders/${orderId}/pay`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ channel: 'qris' });
    const firstMidtransId = first.body.data.payment.midtransOrderId;

    await new Promise((r) => setTimeout(r, 15));
    const second = await request(app)
      .post(`/api/payments/orders/${orderId}/pay`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ channel: 'va_bca' });
    expect(second.body.data.payment.midtransOrderId).not.toBe(firstMidtransId);

    // Late webhook arrives for firstMidtransId (QRIS)
    const gross = String(first.body.data.grandTotal);
    const sig = crypto
      .createHash('sha512')
      .update(`${firstMidtransId}200${gross}${process.env.MIDTRANS_SERVER_KEY}`)
      .digest('hex');

    const wh = await request(app).post('/api/webhooks/midtrans').send({
      order_id: firstMidtransId,
      status_code: '200',
      gross_amount: gross,
      signature_key: sig,
      transaction_status: 'settlement',
    });
    expect(wh.status).toBe(200);

    const updated = await Order.findById(orderId);
    expect(updated.paymentStatus).toBe('lunas');
  });

  test('#5, #7, #8, #11, #15: Cancelled lunas excluded from omzet, chat >150 returns newest, RBAC & CSV neutralization', async () => {
    const adminToken = await loginAs('admin@laundryku.id');
    const kurirToken = await loginAs('kurir@laundryku.id');
    const memberToken = await loginAs('member@laundryku.id');
    const svc = await Service.findOne({ isActive: true });

    // #5 & #11: Walk-in order with formula name -> pay -> cancel -> excluded from omzetLunas & neutralized in CSV
    const walkIn = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        isWalkIn: true,
        customerName: '=CMD|calc',
        customerPhone: '081299998888',
        items: [{ serviceId: String(svc._id), qty: 3 }],
      });
    const walkInId = walkIn.body.data._id;
    await request(app).put(`/api/orders/${walkInId}/pay/confirm`).set('Authorization', `Bearer ${adminToken}`).send({});

    const beforeCancel = await request(app).get('/api/expenses').set('Authorization', `Bearer ${adminToken}`);
    const omzetBefore = beforeCancel.body.summary.omzetLunas;

    await request(app).put(`/api/orders/${walkInId}/cancel`).set('Authorization', `Bearer ${adminToken}`).send({ reason: 'Refund' });
    const afterCancel = await request(app).get('/api/expenses').set('Authorization', `Bearer ${adminToken}`);
    expect(afterCancel.body.summary.omzetLunas).toBe(omzetBefore - walkIn.body.data.totalAmount);

    // #11: CSV neutralizes leading "="
    const csv = await request(app).get('/api/expenses/report.csv').set('Authorization', `Bearer ${adminToken}`);
    expect(csv.text).toContain('"\'=CMD|calc"');

    // #8a: Kurir cannot read unrelated walk-in order by ID
    const kurirSpy = await request(app).get(`/api/orders/${walkInId}`).set('Authorization', `Bearer ${kurirToken}`);
    expect(kurirSpy.status).toBe(403);

    // #8b: Normal admin cannot unlock superadmin
    const superadmin = await User.findOne({ role: 'superadmin' });
    const unlockAttempt = await request(app)
      .put(`/api/users/${superadmin._id}/unlock`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(unlockAttempt.status).toBe(403);

    // #7: Chat >150 messages returns newest 150 including message #155
    const member = await User.findOne({ email: 'member@laundryku.id' });
    const bulk = Array.from({ length: 155 }, (_, i) => ({
      threadKey: `member:${member._id}`,
      memberId: member._id,
      memberName: member.name,
      senderId: member._id,
      senderName: member.name,
      senderRole: 'member',
      body: `Pesan ke-${i + 1}`,
      createdAt: new Date(Date.now() + i * 1000),
    }));
    await ChatMessage.insertMany(bulk);
    const chatRes = await request(app).get('/api/chat/messages').set('Authorization', `Bearer ${memberToken}`);
    expect(chatRes.body.data.length).toBe(150);
    expect(chatRes.body.data[chatRes.body.data.length - 1].body).toBe('Pesan ke-155');

    // #15: Complaint resolve validates enum
    const comp = await Complaint.create({
      memberId: member._id,
      customerName: member.name,
      subject: 'Test',
      description: 'Test desc',
    });
    const badResolve = await request(app)
      .put(`/api/complaints/${comp._id}/resolve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ngawur' });
    expect(badResolve.status).toBe(400);
  });
});
