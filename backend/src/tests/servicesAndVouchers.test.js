import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { startTestDB, clearTestDB, stopTestDB } from './testHelper.js';
import { createApp } from '../app.js';
import { createAuthRouter } from '../routes/auth.js';
import { servicesRouter } from '../routes/services.js';
import { vouchersRouter } from '../routes/vouchers.js';
import { seedDatabase } from '../seed/seed.js';

describe('Task 3: Services CRUD (/api/services + /api/items alias) & Vouchers CRUD', () => {
  let app;
  let adminToken;
  let memberToken;

  beforeAll(async () => {
    await startTestDB();
    app = createApp({
      auth: createAuthRouter(),
      services: servicesRouter,
      vouchers: vouchersRouter,
    });
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedDatabase();
    const a = await request(app).post('/api/auth/login').send({
      identifier: 'admin@laundryku.id',
      password: 'LaundryKu2026!',
    });
    adminToken = a.body.data.token;
    const m = await request(app).post('/api/auth/login').send({
      identifier: 'member@laundryku.id',
      password: 'LaundryKu2026!',
    });
    memberToken = m.body.data.token;
  });

  afterAll(async () => {
    await stopTestDB();
  });

  test('public GET /api/services & /api/items return active services; Member cannot mutate', async () => {
    const res1 = await request(app).get('/api/services');
    expect(res1.status).toBe(200);
    expect(res1.body.sukses).toBe(true);
    expect(res1.body.jumlah).toBe(8);

    const res2 = await request(app).get('/api/items');
    expect(res2.status).toBe(200);
    expect(res2.body.jumlah).toBe(8);

    const forbidden = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ name: 'Hacked', price: 1000 });
    expect(forbidden.status).toBe(403);
  });

  test('Admin CRUD on /api/services and Indonesian alias /api/items works end-to-end', async () => {
    const created = await request(app)
      .post('/api/items')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ nama: 'Cuci Gorden Hotel', harga: 42000, kategori: 'bedcover', unit: 'pcs', etaHours: 48 });
    expect(created.status).toBe(201);
    expect(created.body.data.name).toBe('Cuci Gorden Hotel');
    expect(created.body.data.price).toBe(42000);
    const id = created.body.data._id;

    const updated = await request(app)
      .put(`/api/services/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: 45000 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.price).toBe(45000);

    const badId = await request(app).get('/api/services/not-an-id');
    expect(badId.status).toBe(400);

    const deleted = await request(app)
      .delete(`/api/services/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(200);

    const notFound = await request(app).get(`/api/services/${id}`);
    expect(notFound.status).toBe(404);
  });

  test('Voucher validation enforces minOrder and computes capped percentage discount', async () => {
    const tooLow = await request(app)
      .post('/api/vouchers/validate')
      .send({ code: 'HEMAT20', subtotal: 15000 });
    expect(tooLow.status).toBe(400);

    const valid = await request(app)
      .post('/api/vouchers/validate')
      .send({ code: 'HEMAT20', subtotal: 120000 });
    expect(valid.status).toBe(200);
    expect(valid.body.data.discountAmount).toBe(20000); // capped at maxDiscount 20,000
  });
});
