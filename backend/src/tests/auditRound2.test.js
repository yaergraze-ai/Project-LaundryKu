import { describe, test, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { startTestDB, clearTestDB, stopTestDB } from './testHelper.js';
import { createApp } from '../app.js';
import { createAuthRouter } from '../routes/auth.js';
import { createPaymentsRouter } from '../routes/payments.js';
import { ordersRouter } from '../routes/orders.js';
import { usersRouter } from '../routes/users.js';
import { pointsRouter } from '../routes/points.js';
import { expensesRouter } from '../routes/expenses.js';
import { chatRouter } from '../routes/chat.js';
import { vouchersRouter } from '../routes/vouchers.js';
import { servicesRouter } from '../routes/services.js';
import { seedDatabase } from '../seed/seed.js';
import { getLastSentOtp, clearSentOtps } from '../services/mailService.js';
import { computeTotpCode, getWibDateString } from '../utils/security.js';
import { Service } from '../models/Service.js';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { Voucher } from '../models/Voucher.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { chargeOrder, applyMidtransTransactionStatus } from '../services/midtransService.js';

describe('Ponytail Audit Round 2 Regressions (#2-#9, #12)', () => {
  let app;
  let memberToken, adminToken, superadminToken, kurirToken;
  let memberUser, kurirUser, superadminUser, kiloSvc;

  beforeAll(async () => {
    await startTestDB();
    app = createApp({
      auth: createAuthRouter({
        verifyGoogleToken: async (idToken) => {
          if (idToken === 'google-2fa-user') {
            return {
              sub: 'google-sub-2fa',
              email: 'google.2fa@gmail.com',
              name: 'Gina Google',
              email_verified: true,
              picture: 'https://lh3.googleusercontent.com/avatar-test',
            };
          }
          throw new Error('Token Google tidak valid');
        },
      }),
      payments: createPaymentsRouter({
        httpClient: async () => ({
          ok: true,
          json: async () => ({
            status_code: '201',
            transaction_id: 'tx-mock-1',
            va_numbers: [{ bank: 'bca', va_number: '1234567890' }],
          }),
        }),
      }),
      orders: ordersRouter,
      users: usersRouter,
      points: pointsRouter,
      expenses: expensesRouter,
      chat: chatRouter,
      vouchers: vouchersRouter,
      services: servicesRouter,
    });
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedDatabase();
    clearSentOtps();
    process.env.MIDTRANS_SERVER_KEY = 'SB-Mid-server-test-key';
    process.env.MIDTRANS_IS_PRODUCTION = 'false';

    const login = async (identifier) => {
      const r = await request(app).post('/api/auth/login').send({ identifier, password: 'LaundryKu2026!' });
      return r.body.data.token;
    };
    memberToken = await login('member@laundryku.id');
    adminToken = await login('admin@laundryku.id');
    superadminToken = await login('superadmin@laundryku.id');
    kurirToken = await login('kurir@laundryku.id');

    memberUser = await User.findOne({ email: 'member@laundryku.id' });
    kurirUser = await User.findOne({ email: 'kurir@laundryku.id' });
    superadminUser = await User.findOne({ email: 'superadmin@laundryku.id' });
    kiloSvc = await Service.findOne({ unit: 'kg', isActive: true });
  });

  afterAll(async () => {
    await stopTestDB();
  });

  test('#2 & #3: weight-confirm clears stale Midtrans invoice & in-flight chargeOrder never overwrites settled lunas', async () => {
    const createRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        items: [{ serviceId: kiloSvc._id, qty: 2 }],
        pickupType: 'dropoff',
        deliveryType: 'self_pickup',
      });
    expect(createRes.status).toBe(201);
    const oid = createRes.body.data._id;

    // Charge VA first (creates pending Midtrans invoice)
    const payRes = await request(app)
      .post(`/api/payments/orders/${oid}/pay`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ channel: 'va_bca' });
    expect(payRes.status).toBe(200);
    expect(payRes.body.data.paymentStatus).toBe('menunggu_pembayaran');
    expect(payRes.body.data.payment.vaNumber).toBe('1234567890');

    // Admin updates actual weight -> creates pending weightAdjustment
    const wRes = await request(app)
      .put(`/api/orders/${oid}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'sedang_dicuci', actualWeightKg: 5 });
    expect(wRes.status).toBe(200);
    expect(wRes.body.data.weightAdjustment.status).toBe('pending');

    // Member approves weight -> stale Midtrans VA must be cleared and paymentStatus reset to belum_bayar
    const confirmRes = await request(app)
      .put(`/api/orders/${oid}/weight-confirm`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ decision: 'approve' });
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.data.paymentStatus).toBe('belum_bayar');
    expect(confirmRes.body.data.paymentFee).toBe(0);
    expect(confirmRes.body.data.payment?.midtransOrderId || null).toBeNull();

    // #3: Race between in-flight chargeOrder and Midtrans settlement webhook
    const freshOrder = await Order.findById(oid);
    const raceHttp = async () => {
      // Simulate webhook settling the order while /v2/charge is in flight
      await applyMidtransTransactionStatus(freshOrder._id, 'settlement');
      return {
        ok: true,
        json: async () => ({
          status_code: '201',
          transaction_id: 'tx-late',
          va_numbers: [{ bank: 'bca', va_number: '99999999' }],
        }),
      };
    };
    const afterRace = await chargeOrder({ order: freshOrder, channel: 'va_bca', httpClient: raceHttp });
    expect(afterRace.paymentStatus).toBe('lunas');
  });

  test('#4 & #12: Google-only account must verify TOTP/OTP to disable 2FA & OTP cooldown returns 429', async () => {
    const g = await request(app).post('/api/auth/google').send({ idToken: 'google-2fa-user' });
    expect(g.status).toBe(200);
    const gToken = g.body.data.token;

    // Enable TOTP 2FA on Google-only account
    const setup = await request(app).post('/api/auth/2fa/totp/setup').set('Authorization', `Bearer ${gToken}`);
    const secret = setup.body.data.secret;
    const enable = await request(app)
      .post('/api/auth/2fa/totp/enable')
      .set('Authorization', `Bearer ${gToken}`)
      .send({ code: computeTotpCode(secret) });
    expect(enable.status).toBe(200);

    // Attempt to disable 2FA with empty body MUST fail (400)
    const emptyDisable = await request(app)
      .post('/api/auth/2fa/disable')
      .set('Authorization', `Bearer ${gToken}`)
      .send({});
    expect(emptyDisable.status).toBe(400);

    // Disable with valid TOTP code succeeds
    const validDisable = await request(app)
      .post('/api/auth/2fa/disable')
      .set('Authorization', `Bearer ${gToken}`)
      .send({ code: computeTotpCode(secret) });
    expect(validDisable.status).toBe(200);
    expect(validDisable.body.data.twoFactor.enabled).toBe(false);

    // Enable Email 2FA -> empty disable fails, request-otp + valid OTP succeeds
    await request(app).post('/api/auth/2fa/email/enable').set('Authorization', `Bearer ${gToken}`);
    const emptyEmailDisable = await request(app)
      .post('/api/auth/2fa/disable')
      .set('Authorization', `Bearer ${gToken}`)
      .send({});
    expect(emptyEmailDisable.status).toBe(400);

    const reqOtp1 = await request(app)
      .post('/api/auth/2fa/disable/request-otp')
      .set('Authorization', `Bearer ${gToken}`);
    expect(reqOtp1.status).toBe(200);

    // #12: Immediate second OTP request hits 60s DB cooldown (429)
    const reqOtp2 = await request(app)
      .post('/api/auth/2fa/disable/request-otp')
      .set('Authorization', `Bearer ${gToken}`);
    expect(reqOtp2.status).toBe(429);

    const otp = getLastSentOtp('google.2fa@gmail.com');
    const okEmailDisable = await request(app)
      .post('/api/auth/2fa/disable')
      .set('Authorization', `Bearer ${gToken}`)
      .send({ code: otp });
    expect(okEmailDisable.status).toBe(200);
    expect(okEmailDisable.body.data.twoFactor.enabled).toBe(false);
  });

  test('#5: Normal admin cannot create/promote/edit/delete superadmin', async () => {
    const createSuper = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Fake Super',
        email: 'fakesuper@laundryku.id',
        password: 'Password123!',
        role: 'superadmin',
      });
    expect(createSuper.status).toBe(403);

    const promoteSelf = await request(app)
      .put(`/api/users/${memberUser._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'superadmin' });
    expect(promoteSelf.status).toBe(403);

    const editSuper = await request(app)
      .put(`/api/users/${superadminUser._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(editSuper.status).toBe(403);

    const delSuper = await request(app)
      .delete(`/api/users/${superadminUser._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delSuper.status).toBe(403);

    // Superadmin CAN update other users cleanly
    const okUpdate = await request(app)
      .put(`/api/users/${memberUser._id}`)
      .set('Authorization', `Bearer ${superadminToken}`)
      .send({ name: 'Budi Updated' });
    expect(okUpdate.status).toBe(200);
  });

  test('#6: Points redemption refunds points if Voucher.create throws', async () => {
    await User.updateOne({ _id: memberUser._id }, { $set: { points: 150 } });
    const spy = vi.spyOn(Voucher, 'create').mockRejectedValueOnce(new Error('DB transient error'));

    const res = await request(app)
      .post('/api/points/redeem')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ rewardId: 'reward-5k' });
    expect(res.status).toBe(500);
    spy.mockRestore();

    const after = await User.findById(memberUser._id);
    expect(after.points).toBe(150);
  });

  test('#7 & #8 & #9: Production hides simulatorUrl, concurrent cancel refunds voucher once, CSV uses WIB, COD summary aggregates >100 rows & Chat aggregates threads', async () => {
    // #7: Production hides simulatorUrl
    process.env.MIDTRANS_IS_PRODUCTION = 'true';
    const ordProd = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        items: [{ serviceId: kiloSvc._id, qty: 2 }],
        pickupType: 'dropoff',
        deliveryType: 'self_pickup',
      });
    const payProd = await request(app)
      .post(`/api/payments/orders/${ordProd.body.data._id}/pay`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ channel: 'va_bca' });
    expect(payProd.status).toBe(200);
    expect(payProd.body.data.payment.simulatorUrl).toBeNull();
    process.env.MIDTRANS_IS_PRODUCTION = 'false';

    // #8: Concurrent cancel refunds voucher quota only once
    const v = await Voucher.create({
      code: 'ONCECANCEL',
      title: 'Test Once Cancel',
      discountType: 'fixed',
      discountValue: 5000,
      minOrder: 10000,
      maxDiscount: 5000,
      quota: 5,
      usedCount: 2,
      expiresAt: new Date(Date.now() + 86400000),
      isActive: true,
    });
    const ordV = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        items: [{ serviceId: kiloSvc._id, qty: 3 }],
        pickupType: 'dropoff',
        deliveryType: 'self_pickup',
        voucherCode: 'ONCECANCEL',
      });
    expect(ordV.status).toBe(201); // usedCount is now 3
    const [c1, c2] = await Promise.all([
      request(app).put(`/api/orders/${ordV.body.data._id}/cancel`).set('Authorization', `Bearer ${memberToken}`).send({}),
      request(app).put(`/api/orders/${ordV.body.data._id}/cancel`).set('Authorization', `Bearer ${memberToken}`).send({}),
    ]);
    expect([c1.status, c2.status].sort()).toEqual([200, 400]);
    const vAfter = await Voucher.findById(v._id);
    expect(vAfter.usedCount).toBe(2);

    // #8: CSV uses WIB date (+07:00) for late-night UTC order (2026-12-01T19:00:00Z = 2026-12-02 02:00 WIB)
    const lateUtcDate = new Date('2026-12-01T19:00:00.000Z');
    await Order.collection.updateOne({ _id: (await Order.findById(ordV.body.data._id))._id }, { $set: { createdAt: lateUtcDate } });
    const csvRes = await request(app).get('/api/expenses/report.csv').set('Authorization', `Bearer ${adminToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain(`"${ordV.body.data.ticketCode}","${getWibDateString(lateUtcDate)}"`);

    // #9: COD summary aggregates beyond 100 rows
    const codDocs = Array.from({ length: 105 }, (_, i) => ({
      ticketCode: `LDR-COD-${String(i).padStart(4, '0')}`,
      memberId: memberUser._id,
      customerName: 'Pelanggan COD',
      customerPhone: '081200000000',
      items: [{ serviceId: kiloSvc._id, serviceName: kiloSvc.name, unit: 'kg', price: 7000, qty: 1, subtotal: 7000 }],
      subtotal: 7000,
      totalAmount: 10000,
      grandTotal: 10000,
      status: 'selesai',
      paymentStatus: 'lunas',
      courierId: kurirUser._id,
      courierName: kurirUser.name,
      courierCodSettled: false,
      payment: { channel: 'cod', method: 'cod', paidAt: new Date(Date.now() - i * 1000) },
    }));
    await Order.insertMany(codDocs);
    const codRes = await request(app).get('/api/orders/courier/cod-summary').set('Authorization', `Bearer ${kurirToken}`);
    expect(codRes.status).toBe(200);
    expect(codRes.body.data.orders.length).toBe(100);
    expect(codRes.body.data.unsettledCount).toBeGreaterThanOrEqual(105);
    expect(codRes.body.data.unsettledAmount).toBeGreaterThanOrEqual(1050000);

    // #9: Chat threads aggregation returns accurate unreadCount & latest message
    await ChatMessage.create([
      {
        threadKey: `member:${memberUser._id}`,
        memberId: memberUser._id,
        memberName: memberUser.name,
        senderId: memberUser._id,
        senderName: memberUser.name,
        senderRole: 'member',
        body: 'Pesan pertama',
        isReadByMember: true,
        isReadByOutlet: false,
        createdAt: new Date(Date.now() - 5000),
      },
      {
        threadKey: `member:${memberUser._id}`,
        memberId: memberUser._id,
        memberName: memberUser.name,
        senderId: memberUser._id,
        senderName: memberUser.name,
        senderRole: 'member',
        body: 'Pesan terbaru',
        isReadByMember: true,
        isReadByOutlet: false,
        createdAt: new Date(),
      },
    ]);
    const threadsRes = await request(app).get('/api/chat/threads').set('Authorization', `Bearer ${adminToken}`);
    expect(threadsRes.status).toBe(200);
    const hit = threadsRes.body.data.find((t) => t.threadKey === `member:${memberUser._id}`);
    expect(hit.lastMessage).toBe('Pesan terbaru');
    expect(hit.unreadCount).toBeGreaterThanOrEqual(2);
  });
});
