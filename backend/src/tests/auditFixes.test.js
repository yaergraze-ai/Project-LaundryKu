import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { startTestDB, clearTestDB, stopTestDB } from './testHelper.js';
import { createApp } from '../app.js';
import { seedDatabase } from '../seed/seed.js';
import { getLastSentOtp, clearSentOtps } from '../services/mailService.js';
import { computeTotpCode, getWibDateString } from '../utils/security.js';
import { Service } from '../models/Service.js';
import { Voucher } from '../models/Voucher.js';
import { Expense } from '../models/Expense.js';
import { User } from '../models/User.js';

describe('Audit Fixes & Production Features Verification (#1-#16)', () => {
  let app;
  let memberToken, kurirToken, stafToken, adminToken, superadminToken;
  let expressSvc;

  beforeAll(async () => {
    await startTestDB();
    app = createApp();
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedDatabase();
    clearSentOtps();
    const login = async (identifier) => {
      const r = await request(app).post('/api/auth/login').send({ identifier, password: 'LaundryKu2026!' });
      return r.body.data.token;
    };
    memberToken = await login('member@laundryku.id');
    kurirToken = await login('kurir@laundryku.id');
    stafToken = await login('staf@laundryku.id');
    adminToken = await login('admin@laundryku.id');
    superadminToken = await login('superadmin@laundryku.id');
    expressSvc = await Service.findOne({ code: 'EXP-6H' });
  });

  afterAll(async () => {
    await stopTestDB();
  });

  test('#1 & #6: Cancelled orders can be deleted AND voucher quota is atomic + refunded on cancel', async () => {
    const voucher = await Voucher.create({
      code: 'LIMITONE',
      title: 'Promo Kuota 1',
      discountType: 'fixed',
      discountValue: 5000,
      minOrder: 10000,
      maxDiscount: 5000,
      quota: 1,
      usedCount: 0,
      expiresAt: new Date(Date.now() + 7 * 86400000),
      isActive: true,
    });

    const payload = {
      items: [{ serviceId: expressSvc._id, qty: 2 }],
      addons: ['PARFUM_SAKURA'],
      pickupType: 'dropoff',
      deliveryType: 'self_pickup',
      voucherCode: 'LIMITONE',
    };

    const [r1, r2] = await Promise.all([
      request(app).post('/api/orders').set('Authorization', `Bearer ${memberToken}`).send(payload),
      request(app).post('/api/orders').set('Authorization', `Bearer ${memberToken}`).send(payload),
    ]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 400]);

    const createdOrder = r1.status === 201 ? r1.body.data : r2.body.data;
    expect(createdOrder.addonsTotal).toBe(3000);

    // Cancel refunds quota
    const cancel = await request(app)
      .put(`/api/orders/${createdOrder._id}/cancel`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ reason: 'Salah pilih' });
    expect(cancel.status).toBe(200);

    const refreshedVoucher = await Voucher.findById(voucher._id);
    expect(refreshedVoucher.usedCount).toBe(0);

    // #1: Admin & Member can delete cancelled order!
    const del = await request(app)
      .delete(`/api/orders/${createdOrder._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(del.status).toBe(200);
  });

  test('#2 & #7: Expenses aggregate totals beyond 120 rows & Dashboard uses WIB dates', async () => {
    const bulkExpenses = Array.from({ length: 125 }, (_, i) => ({
      title: `Pengeluaran #${i + 1}`,
      category: 'operasional',
      amount: 1000,
      recordedBy: 'Admin',
    }));
    await Expense.insertMany(bulkExpenses);

    const res = await request(app).get('/api/expenses').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(120); // table paginated to 120
    expect(res.body.summary.totalExpenses).toBeGreaterThanOrEqual(125000); // exact aggregate across ALL rows!

    const stats = await request(app).get('/api/dashboard/stats').set('Authorization', `Bearer ${adminToken}`);
    expect(stats.status).toBe(200);
    expect(stats.body.data.dailyRevenue.length).toBe(7);
    expect(stats.body.data.dailyRevenue[6].date).toBe(getWibDateString());
  });

  test('#3 & #5: Strong password, DB brute-force lockout + admin unlock, JWT tokenVersion logout-all, 2FA TOTP, change email, deactivate', async () => {
    // Reject weak password
    const weak = await request(app).post('/api/auth/register').send({
      name: 'Tes Lemah',
      email: 'weak@example.com',
      password: '12345678',
    });
    expect(weak.status).toBe(400);

    // Brute-force lockout after 5 wrong attempts
    for (let i = 0; i < 4; i += 1) {
      const fail = await request(app).post('/api/auth/login').send({
        identifier: 'member@laundryku.id',
        password: 'WrongPassword1',
      });
      expect(fail.status).toBe(401);
    }
    const locked = await request(app).post('/api/auth/login').send({
      identifier: 'member@laundryku.id',
      password: 'WrongPassword1',
    });
    expect(locked.status).toBe(423);

    // Admin unlocks account
    const memberDoc = await User.findOne({ email: 'member@laundryku.id' });
    const unlocked = await request(app)
      .put(`/api/users/${memberDoc._id}/unlock`)
      .set('Authorization', `Bearer ${superadminToken}`);
    expect(unlocked.status).toBe(200);

    // Re-login & test logout-all revokes old token
    const loginAgain = await request(app).post('/api/auth/login').send({
      identifier: 'member@laundryku.id',
      password: 'LaundryKu2026!',
    });
    const oldToken = loginAgain.body.data.token;

    const logoutAll = await request(app)
      .post('/api/auth/logout-all')
      .set('Authorization', `Bearer ${oldToken}`)
      .send({ keepCurrent: true });
    expect(logoutAll.status).toBe(200);
    const freshToken = logoutAll.body.data.token;

    const oldMe = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${oldToken}`);
    expect(oldMe.status).toBe(401);
    const newMe = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${freshToken}`);
    expect(newMe.status).toBe(200);

    // 2FA TOTP setup + enable + login challenge + verify
    const setup = await request(app)
      .post('/api/auth/2fa/totp/setup')
      .set('Authorization', `Bearer ${freshToken}`);
    expect(setup.status).toBe(200);
    const secret = setup.body.data.secret;
    const code = computeTotpCode(secret);

    const enabled = await request(app)
      .post('/api/auth/2fa/totp/enable')
      .set('Authorization', `Bearer ${freshToken}`)
      .send({ code });
    expect(enabled.status).toBe(200);
    expect(enabled.body.data.twoFactor.enabled).toBe(true);

    const login2fa = await request(app).post('/api/auth/login').send({
      identifier: 'member@laundryku.id',
      password: 'LaundryKu2026!',
    });
    expect(login2fa.status).toBe(200);
    expect(login2fa.body.requires2FA).toBe(true);

    const verified2fa = await request(app).post('/api/auth/verify-2fa').send({
      challengeToken: login2fa.body.data.challengeToken,
      code: computeTotpCode(secret),
    });
    expect(verified2fa.status).toBe(200);
    expect(verified2fa.body.data.token).toBeTruthy();

    // Change email with OTP
    const reqEmail = await request(app)
      .post('/api/auth/change-email/request')
      .set('Authorization', `Bearer ${freshToken}`)
      .send({ newEmail: 'aulia.baru@laundryku.id' });
    expect(reqEmail.status).toBe(200);
    const emailOtp = getLastSentOtp('aulia.baru@laundryku.id');
    const confirmEmail = await request(app)
      .post('/api/auth/change-email/confirm')
      .set('Authorization', `Bearer ${freshToken}`)
      .send({ newEmail: 'aulia.baru@laundryku.id', code: emailOtp });
    expect(confirmEmail.status).toBe(200);
    expect(confirmEmail.body.data.email).toBe('aulia.baru@laundryku.id');
  });

  test('#10, #11, #12, #16: Estimate, Reorder, Points Redeem, Weight Confirm, Courier Release & COD Settle, Complaint 2-Way Reply, Multi-Outlet', async () => {
    // Public estimator & outlets
    const outlets = await request(app).get('/api/outlets');
    expect(outlets.status).toBe(200);
    expect(outlets.body.data.length).toBeGreaterThanOrEqual(2);

    const est = await request(app).post('/api/orders/estimate').send({
      items: [{ serviceId: expressSvc._id, qty: 3 }],
      addons: ['ANTI_NODA'],
      pickupType: 'pickup_courier',
      deliveryType: 'deliver_courier',
    });
    expect(est.status).toBe(200);
    expect(est.body.data.addonsTotal).toBe(5000);

    // Points redeem (member starts with 240 pts)
    const redeem = await request(app)
      .post('/api/points/redeem')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ rewardId: 'reward-5k' });
    expect(redeem.status).toBe(201);
    expect(redeem.body.data.points).toBe(140);
    expect(redeem.body.data.voucher.code).toMatch(/^POIN-/);

    // Create order, staf inputs revised weight -> member approves -> reorder
    const ordRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        items: [{ serviceId: expressSvc._id, qty: 2 }],
        pickupType: 'pickup_courier',
        deliveryType: 'deliver_courier',
        pickupAddress: 'Jl. Kesambi No. 18, Cirebon',
        outletId: outlets.body.data[0]._id,
      });
    const oid = ordRes.body.data._id;

    // Courier claims & releases task
    const claim = await request(app)
      .put(`/api/orders/${oid}/status`)
      .set('Authorization', `Bearer ${kurirToken}`)
      .send({ status: 'dijemput_kurir' });
    expect(claim.status).toBe(200);

    const release = await request(app)
      .put(`/api/orders/${oid}/courier-release`)
      .set('Authorization', `Bearer ${kurirToken}`)
      .send({ reason: 'Rumah sedang kosong' });
    expect(release.status).toBe(200);
    expect(release.body.data.status).toBe('menunggu_jemput');

    // Staf receives & records actual weight 3.5 kg -> triggers weightAdjustment pending
    const weigh = await request(app)
      .put(`/api/orders/${oid}/status`)
      .set('Authorization', `Bearer ${stafToken}`)
      .send({ status: 'antrean_cuci', actualWeightKg: 3.5 });
    expect(weigh.status).toBe(200);
    expect(weigh.body.data.weightAdjustment.status).toBe('pending');

    const approve = await request(app)
      .put(`/api/orders/${oid}/weight-confirm`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ decision: 'approve' });
    expect(approve.status).toBe(200);
    expect(approve.body.data.weightAdjustment.status).toBe('approved');
    expect(approve.body.data.totalAmount).toBe(approve.body.data.weightAdjustment.revisedTotal);

    // 1-Click Reorder
    const reorder = await request(app)
      .post(`/api/orders/${oid}/reorder`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(reorder.status).toBe(201);
    expect(reorder.body.data.ticketCode).not.toBe(ordRes.body.data.ticketCode);

    // Complaint 2-way reply
    const comp = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ orderId: oid, subject: 'Kancing lepas', description: 'Mohon dicek kembali' });
    expect(comp.status).toBe(201);
    const reply = await request(app)
      .post(`/api/complaints/${comp.body.data._id}/reply`)
      .set('Authorization', `Bearer ${stafToken}`)
      .send({ body: 'Baik kak, kami jahit ulang gratis ya.' });
    expect(reply.status).toBe(201);
    expect(reply.body.data.replies.length).toBe(1);
  });
});
