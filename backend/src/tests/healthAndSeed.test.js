import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { startTestDB, clearTestDB, stopTestDB } from './testHelper.js';
import { createApp } from '../app.js';
import { seedDatabase } from '../seed/seed.js';

describe('Task 1: Health endpoint and idempotent seeder', () => {
  let app;

  beforeAll(async () => {
    await startTestDB();
    app = createApp();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await stopTestDB();
  });

  test('GET /api/health returns 200 with sukses: true and database connected', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.sukses).toBe(true);
    expect(res.body.data.database).toBe('connected');
    expect(res.body.data.service).toBe('LaundryKu API');
  });

  test('seedDatabase is idempotent and creates 4 role accounts, 8 services, 3 vouchers, 3 orders, and reviews', async () => {
    const first = await seedDatabase();
    const second = await seedDatabase();
    expect(first.users).toBe(4);
    expect(second.users).toBe(4);
    expect(second.services).toBe(8);
    expect(second.vouchers).toBe(3);
    expect(second.orders).toBeGreaterThanOrEqual(3);
    expect(second.reviews).toBeGreaterThanOrEqual(2);
  });
});
