import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { startTestDB, clearTestDB, stopTestDB } from './testHelper.js';
import { createApp } from '../app.js';
import { seedDatabase } from '../seed/seed.js';
import { getLastSentOtp, clearSentOtps } from '../services/mailService.js';
import { Service } from '../models/Service.js';

describe('Security Hardening Regressions (Code Review Fixes)', () => {
  let app;
  let memberToken, kurirToken, stafToken, adminToken;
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
    expressSvc = await Service.findOne({ code: 'EXP-6H' });
  });

  afterAll(async () => {
    await stopTestDB();
  });

  test('reset-password enforces 5-attempt OTP lockout', async () => {
    await request(app).post('/api/auth/forgot-password').send({ email: 'member@laundryku.id' });
    const realOtp = getLastSentOtp('member@laundryku.id');
    const wrongOtp = realOtp === '000000' ? '111111' : '000000';

    for (let i = 0; i < 5; i += 1) {
      const fail = await request(app).post('/api/auth/reset-password').send({
        email: 'member@laundryku.id',
        code: wrongOtp,
        newPassword: 'NewPassword9!',
      });
      expect(fail.status).toBe(400);
    }

    const locked = await request(app).post('/api/auth/reset-password').send({
      email: 'member@laundryku.id',
      code: realOtp,
      newPassword: 'NewPassword9!',
    });
    expect(locked.status).toBe(429);
  });

  test('chat blocks kurir and prevents member threadKey hijacking (IDOR)', async () => {
    const kurirChat = await request(app).get('/api/chat/threads').set('Authorization', `Bearer ${kurirToken}`);
    expect(kurirChat.status).toBe(403);

    const forged = await request(app)
      .post('/api/chat/messages')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ threadKey: 'member:000000000000000000000001', body: 'Trying to inject' });
    expect(forged.status).toBe(201);
    expect(forged.body.data.threadKey).not.toBe('member:000000000000000000000001');
  });

  test('RBAC guards: kurir cannot confirm unclaimed COD or charge Midtrans; staf cannot finish courier delivery; cancelled order cannot be paid', async () => {
    const ord = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        items: [{ serviceId: expressSvc._id, qty: 2 }],
        pickupType: 'dropoff',
        deliveryType: 'deliver_courier',
        deliveryAddress: 'Jl. Cipto No. 99 Cirebon',
      });
    expect(ord.status).toBe(201);
    const oid = ord.body.data._id;

    // Kurir cannot confirm COD on unclaimed order
    const unclaimedCod = await request(app)
      .put(`/api/orders/${oid}/pay/confirm`)
      .set('Authorization', `Bearer ${kurirToken}`)
      .send({});
    expect(unclaimedCod.status).toBe(403);

    // Kurir cannot charge Midtrans
    const kurirPay = await request(app)
      .post(`/api/payments/orders/${oid}/pay`)
      .set('Authorization', `Bearer ${kurirToken}`)
      .send({ channel: 'qris' });
    expect(kurirPay.status).toBe(403);

    // Move to siap_antar and pay via staf -> staf STILL cannot mark selesai because deliveryType is deliver_courier
    await request(app).put(`/api/orders/${oid}/status`).set('Authorization', `Bearer ${stafToken}`).send({ status: 'sedang_dicuci' });
    await request(app).put(`/api/orders/${oid}/status`).set('Authorization', `Bearer ${stafToken}`).send({ status: 'setrika_packing' });
    await request(app).put(`/api/orders/${oid}/status`).set('Authorization', `Bearer ${stafToken}`).send({ status: 'siap_antar' });
    await request(app).put(`/api/orders/${oid}/pay/confirm`).set('Authorization', `Bearer ${stafToken}`).send({});

    const stafFinishDeliver = await request(app)
      .put(`/api/orders/${oid}/status`)
      .set('Authorization', `Bearer ${stafToken}`)
      .send({ status: 'selesai' });
    expect(stafFinishDeliver.status).toBe(403);

    // Cancelled order cannot be confirmed lunas
    const ord2 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        items: [{ serviceId: expressSvc._id, qty: 1 }],
        pickupType: 'dropoff',
        deliveryType: 'self_pickup',
      });
    const oid2 = ord2.body.data._id;
    await request(app).put(`/api/orders/${oid2}/cancel`).set('Authorization', `Bearer ${memberToken}`).send({});
    const payCancelled = await request(app)
      .put(`/api/orders/${oid2}/pay/confirm`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(payCancelled.status).toBe(400);
  });
});
