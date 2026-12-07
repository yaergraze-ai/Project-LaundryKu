import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { startTestDB, clearTestDB, stopTestDB } from './testHelper.js';
import { createApp } from '../app.js';
import { createAuthRouter } from '../routes/auth.js';
import { servicesRouter } from '../routes/services.js';
import { vouchersRouter } from '../routes/vouchers.js';
import { ordersRouter } from '../routes/orders.js';
import { dashboardRouter } from '../routes/dashboard.js';
import { usersRouter } from '../routes/users.js';
import { notificationsRouter } from '../routes/notifications.js';
import { reviewsRouter } from '../routes/reviews.js';
import { chatRouter } from '../routes/chat.js';
import { seedDatabase } from '../seed/seed.js';
import { Service } from '../models/Service.js';
import { User } from '../models/User.js';

describe('Task 4: Orders Workflow, RBAC, COD Confirm, Walk-in, Dashboard, Reviews & Chat', () => {
  let app;
  let adminToken, stafToken, kurirToken, memberToken;
  let expressSvc, bedcoverSvc;

  beforeAll(async () => {
    await startTestDB();
    app = createApp({
      auth: createAuthRouter(),
      services: servicesRouter,
      vouchers: vouchersRouter,
      orders: ordersRouter,
      dashboard: dashboardRouter,
      users: usersRouter,
      notifications: notificationsRouter,
      reviews: reviewsRouter,
      chat: chatRouter,
    });
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedDatabase();
    const login = async (identifier) => {
      const r = await request(app).post('/api/auth/login').send({ identifier, password: 'LaundryKu2026!' });
      return r.body.data.token;
    };
    adminToken = await login('admin@laundryku.id');
    stafToken = await login('staf@laundryku.id');
    kurirToken = await login('kurir@laundryku.id');
    memberToken = await login('member@laundryku.id');
    expressSvc = await Service.findOne({ code: 'EXP-6H' });
    bedcoverSvc = await Service.findOne({ code: 'BED-KG' });
  });

  afterAll(async () => {
    await stopTestDB();
  });

  test('server-side pricing (Rp5rb/leg, gratis >= Rp50rb), RBAC lifecycle, COD completion guard & review', async () => {
    // 1. Subtotal 36,000 + pickup + deliver => Rp10,000 deliveryFee
    const c1 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        items: [{ serviceId: expressSvc._id, qty: 3 }],
        pickupType: 'pickup_courier',
        deliveryType: 'deliver_courier',
        pickupAddress: 'Jl. Kesambi No. 18',
        deliveryAddress: 'Jl. Kesambi No. 18',
      });
    expect(c1.status).toBe(201);
    expect(c1.body.data.subtotal).toBe(36000);
    expect(c1.body.data.deliveryFee).toBe(10000);
    expect(c1.body.data.totalAmount).toBe(46000);
    expect(c1.body.data.status).toBe('menunggu_jemput');
    const orderId = c1.body.data._id;

    // 2. Kurir claims & finishes pickup -> antrean_cuci
    const rPickup = await request(app)
      .put(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${kurirToken}`)
      .send({ status: 'dijemput_kurir' });
    expect(rPickup.status).toBe(200);
    expect(rPickup.body.data.courierName).toBe('Budi Kurir');

    const rArrive = await request(app)
      .put(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${kurirToken}`)
      .send({ status: 'antrean_cuci' });
    expect(rArrive.status).toBe(200);

    // 3. Staf washes with actualWeightKg metadata (totalAmount stays locked) and moves to siap_antar (courierId resets!)
    const rWash = await request(app)
      .put(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${stafToken}`)
      .send({ status: 'sedang_dicuci', actualWeightKg: 3.3 });
    expect(rWash.status).toBe(200);
    expect(rWash.body.data.actualWeightKg).toBe(3.3);
    expect(rWash.body.data.totalAmount).toBe(46000);

    await request(app).put(`/api/orders/${orderId}/status`).set('Authorization', `Bearer ${stafToken}`).send({ status: 'setrika_packing' });
    const rReady = await request(app).put(`/api/orders/${orderId}/status`).set('Authorization', `Bearer ${stafToken}`).send({ status: 'siap_antar' });
    expect(rReady.status).toBe(200);
    expect(rReady.body.data.courierId).toBeNull();

    // 4. Kurir claims delivery -> diantar_kurir
    const rDeliver = await request(app).put(`/api/orders/${orderId}/status`).set('Authorization', `Bearer ${kurirToken}`).send({ status: 'diantar_kurir' });
    expect(rDeliver.status).toBe(200);

    // Review Focus #3: Completing unpaid COD order MUST fail with 400
    const blockedFinish = await request(app).put(`/api/orders/${orderId}/status`).set('Authorization', `Bearer ${kurirToken}`).send({ status: 'selesai' });
    expect(blockedFinish.status).toBe(400);
    expect(blockedFinish.body.pesan).toContain('lunas');

    // Confirm cash payment -> marks lunas & awards loyalty points
    const memberBefore = await User.findOne({ email: 'member@laundryku.id' });
    const confirmPay = await request(app).put(`/api/orders/${orderId}/pay/confirm`).set('Authorization', `Bearer ${kurirToken}`).send({});
    expect(confirmPay.status).toBe(200);
    expect(confirmPay.body.data.paymentStatus).toBe('lunas');

    const memberAfter = await User.findOne({ email: 'member@laundryku.id' });
    expect(memberAfter.points).toBe(memberBefore.points + 46);

    // Now completing succeeds!
    const okFinish = await request(app).put(`/api/orders/${orderId}/status`).set('Authorization', `Bearer ${kurirToken}`).send({ status: 'selesai' });
    expect(okFinish.status).toBe(200);
    expect(okFinish.body.data.status).toBe('selesai');

    // Member submits 5-star review for completed order
    const rev = await request(app)
      .post(`/api/reviews/${orderId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ rating: 5, comment: 'Rapi banget dan cepat!' });
    expect(rev.status).toBe(201);
    expect(rev.body.data.rating).toBe(5);
  });

  test('Review Focus #4: Walk-in guest order (memberId: null) completes without crashing on notifications/points', async () => {
    const walkin = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${stafToken}`)
      .send({
        isWalkIn: true,
        customerName: 'Bapak Hendra',
        customerPhone: '081322048891',
        items: [{ serviceId: bedcoverSvc._id, qty: 2 }], // 70,000 => free delivery anyway, dropoff+self_pickup
        pickupType: 'dropoff',
        deliveryType: 'self_pickup',
      });
    expect(walkin.status).toBe(201);
    expect(walkin.body.data.memberId).toBeNull();
    expect(walkin.body.data.status).toBe('antrean_cuci');
    expect(walkin.body.data.deliveryFee).toBe(0);

    const oid = walkin.body.data._id;
    await request(app).put(`/api/orders/${oid}/status`).set('Authorization', `Bearer ${stafToken}`).send({ status: 'sedang_dicuci' });
    await request(app).put(`/api/orders/${oid}/status`).set('Authorization', `Bearer ${stafToken}`).send({ status: 'setrika_packing' });
    await request(app).put(`/api/orders/${oid}/status`).set('Authorization', `Bearer ${stafToken}`).send({ status: 'siap_antar' });
    const paid = await request(app).put(`/api/orders/${oid}/pay/confirm`).set('Authorization', `Bearer ${stafToken}`).send({});
    expect(paid.status).toBe(200);
    const done = await request(app).put(`/api/orders/${oid}/status`).set('Authorization', `Bearer ${stafToken}`).send({ status: 'selesai' });
    expect(done.status).toBe(200);
  });

  test('Public tracking hides email, Member/Admin delete rules, Dashboard stats, and Outlet Chat work cleanly', async () => {
    const track = await request(app).get('/api/orders/track/LDR-261207-4821');
    expect(track.status).toBe(200);
    expect(track.body.data.customerEmail).toBeUndefined();
    expect(track.body.data.status).toBe('sedang_dicuci');

    // Member creates unpaid order and can delete it (UAS demo sync!)
    const ord = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        items: [{ serviceId: expressSvc._id, qty: 5 }], // 60,000 -> gratis ongkir!
        pickupType: 'pickup_courier',
        deliveryType: 'deliver_courier',
        pickupAddress: 'Jl. Kesambi 18',
      });
    expect(ord.body.data.deliveryFee).toBe(0);

    // Staf cannot delete orders
    const stafDel = await request(app).delete(`/api/orders/${ord.body.data._id}`).set('Authorization', `Bearer ${stafToken}`);
    expect(stafDel.status).toBe(403);

    // Member can delete own unpaid initial order
    const memDel = await request(app).delete(`/api/orders/${ord.body.data._id}`).set('Authorization', `Bearer ${memberToken}`);
    expect(memDel.status).toBe(200);

    // Dashboard KPI stats
    const stats = await request(app).get('/api/dashboard/stats').set('Authorization', `Bearer ${adminToken}`);
    expect(stats.status).toBe(200);
    expect(stats.body.data.omzetLunas).toBeGreaterThan(0);
    expect(stats.body.data.dailyRevenue.length).toBe(7);

    // Chat Member <-> Outlet
    const send1 = await request(app)
      .post('/api/chat/messages')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ body: 'Halo kak, apakah bisa dijemput jam 10?' });
    expect(send1.status).toBe(201);
    const threadKey = send1.body.data.threadKey;

    const threads = await request(app).get('/api/chat/threads').set('Authorization', `Bearer ${stafToken}`);
    expect(threads.status).toBe(200);
    expect(threads.body.jumlah).toBe(1);

    const reply = await request(app)
      .post('/api/chat/messages')
      .set('Authorization', `Bearer ${stafToken}`)
      .send({ threadKey, body: 'Bisa kak, kurir Budi segera menuju lokasi!' });
    expect(reply.status).toBe(201);
  });
});
