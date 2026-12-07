import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { startTestDB, clearTestDB, stopTestDB } from './testHelper.js';
import { createApp } from '../app.js';
import { seedDatabase } from '../seed/seed.js';

describe('Enterprise Feature Parity: Inventory, Expenses/Net-Profit, Complaints & Review Reply', () => {
  let app;
  let adminToken, memberToken;

  beforeAll(async () => {
    await startTestDB();
    app = createApp();
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedDatabase();
    const login = async (id) => {
      const r = await request(app).post('/api/auth/login').send({ identifier: id, password: 'LaundryKu2026!' });
      return r.body.data.token;
    };
    adminToken = await login('admin@laundryku.id');
    memberToken = await login('member@laundryku.id');
  });

  afterAll(async () => {
    await stopTestDB();
  });

  test('Inventory CRUD + delta restock works and blocks member access (403)', async () => {
    const blocked = await request(app).get('/api/inventory').set('Authorization', `Bearer ${memberToken}`);
    expect(blocked.status).toBe(403);

    const created = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Parfum Sakura Premium', category: 'pewangi', stock: 12, minStock: 4, unit: 'liter', costPerUnit: 45000 });
    expect(created.status).toBe(201);

    const used = await request(app)
      .put(`/api/inventory/${created.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ delta: -3 });
    expect(used.status).toBe(200);
    expect(used.body.data.stock).toBe(9);
  });

  test('Expenses calculates netProfit (omzetLunas - totalExpenses) & exports valid CSV', async () => {
    const exp = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Beli Deterjen Cair 20L', category: 'bahan_baku', amount: 34500 });
    expect(exp.status).toBe(201);

    const report = await request(app).get('/api/expenses').set('Authorization', `Bearer ${adminToken}`);
    expect(report.status).toBe(200);
    expect(report.body.summary.omzetLunas).toBeGreaterThan(0);
    expect(report.body.summary.netProfit).toBe(
      report.body.summary.omzetLunas - report.body.summary.totalExpenses
    );

    const csv = await request(app).get('/api/expenses/report.csv').set('Authorization', `Bearer ${adminToken}`);
    expect(csv.status).toBe(200);
    expect(csv.text).toContain('TicketCode,Tanggal,Pelanggan');
  });

  test('Member files warranty complaint & Admin resolves it cleanly', async () => {
    const filed = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ ticketCode: 'LDR-261207-4821', subject: 'Kerah kemeja kurang rapi', description: 'Mohon setrika ulang bagian kerah.' });
    expect(filed.status).toBe(201);

    const resolved = await request(app)
      .put(`/api/complaints/${filed.body.data._id}/resolve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'selesai', resolution: 'Sudah disetrika ulang gratis dan dikirim kembali.' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.status).toBe('selesai');
  });
});
