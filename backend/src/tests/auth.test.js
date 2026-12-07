import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { startTestDB, clearTestDB, stopTestDB } from './testHelper.js';
import { createApp } from '../app.js';
import { createAuthRouter } from '../routes/auth.js';
import { getLastSentOtp, clearSentOtps } from '../services/mailService.js';

describe('Task 2: Auth, OTP Verification, Google Sign-In, Profile & Addresses', () => {
  let app;

  beforeAll(async () => {
    await startTestDB();
    app = createApp({
      auth: createAuthRouter({
        verifyGoogleToken: async (idToken) => {
          if (idToken === 'valid-google-token') {
            return {
              sub: 'google-sub-12345',
              email: 'google.user@gmail.com',
              name: 'Nadia Google',
              email_verified: true,
            };
          }
          throw new Error('Token Google tidak valid');
        },
      }),
    });
  });

  beforeEach(async () => {
    await clearTestDB();
    clearSentOtps();
  });

  afterAll(async () => {
    await stopTestDB();
  });

  test('register normalizes +62 phone, blocks unverified login (403 needsVerification), verifies OTP, and logs in', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Budi Member',
      email: 'budi@example.com',
      phone: '+6281234567890',
      password: 'Password123!',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.sukses).toBe(true);
    expect(reg.body.data.phone).toBe('081234567890');

    // Review Focus #1: unverified login rejected with 403 + needsVerification: true
    const blocked = await request(app).post('/api/auth/login').send({
      identifier: 'budi@example.com',
      password: 'Password123!',
    });
    expect(blocked.status).toBe(403);
    expect(blocked.body.sukses).toBe(false);
    expect(blocked.body.needsVerification).toBe(true);

    const otp = getLastSentOtp('budi@example.com');
    expect(otp).toMatch(/^\d{6}$/);

    const verify = await request(app).post('/api/auth/verify-otp').send({
      email: 'budi@example.com',
      code: otp,
    });
    expect(verify.status).toBe(200);
    expect(verify.body.sukses).toBe(true);
    expect(verify.body.data.token).toBeTruthy();

    // Wrong password returns natural Indonesian error
    const wrongPass = await request(app).post('/api/auth/login').send({
      identifier: '081234567890',
      password: 'WrongPassword!',
    });
    expect(wrongPass.status).toBe(401);
    expect(wrongPass.body.pesan).toContain('Kata sandi');

    // Unregistered account returns natural Indonesian error
    const missing = await request(app).post('/api/auth/login').send({
      identifier: 'tidakada@example.com',
      password: 'Password123!',
    });
    expect(missing.status).toBe(401);
    expect(missing.body.pesan).toContain('belum terdaftar');

    // Successful login by normalized phone
    const okLogin = await request(app).post('/api/auth/login').send({
      identifier: '+6281234567890',
      password: 'Password123!',
    });
    expect(okLogin.status).toBe(200);
    expect(okLogin.body.data.token).toBeTruthy();
  });

  test('forgot-password & reset-password resets password cleanly', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Siti',
      email: 'siti@example.com',
      phone: '081299998888',
      password: 'OldPassword1!',
    });
    const regOtp = getLastSentOtp('siti@example.com');
    await request(app).post('/api/auth/verify-otp').send({ email: 'siti@example.com', code: regOtp });

    const forgot = await request(app).post('/api/auth/forgot-password').send({ email: 'siti@example.com' });
    expect(forgot.status).toBe(200);
    const resetOtp = getLastSentOtp('siti@example.com');

    const reset = await request(app).post('/api/auth/reset-password').send({
      email: 'siti@example.com',
      code: resetOtp,
      newPassword: 'NewPassword9!',
    });
    expect(reset.status).toBe(200);

    const loginNew = await request(app).post('/api/auth/login').send({
      identifier: 'siti@example.com',
      password: 'NewPassword9!',
    });
    expect(loginNew.status).toBe(200);
  });

  test('Google GIS sign-in auto-creates verified member and supports address CRUD', async () => {
    const g = await request(app).post('/api/auth/google').send({ idToken: 'valid-google-token' });
    expect(g.status).toBe(200);
    expect(g.body.sukses).toBe(true);
    expect(g.body.data.user.email).toBe('google.user@gmail.com');
    const token = g.body.data.token;

    const add1 = await request(app)
      .post('/api/auth/addresses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        label: 'Rumah',
        recipientName: 'Nadia',
        phone: '081233334444',
        fullAddress: 'Jl. Kesambi No. 10, Cirebon',
        isDefault: true,
      });
    expect(add1.status).toBe(201);
    expect(add1.body.data.length).toBe(1);

    const add2 = await request(app)
      .post('/api/auth/addresses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        label: 'Kampus',
        recipientName: 'Nadia',
        phone: '081233334444',
        fullAddress: 'Jl. Fatahillah Watubelah',
        isDefault: true,
      });
    expect(add2.status).toBe(201);
    expect(add2.body.data.filter((a) => a.isDefault).length).toBe(1);
    expect(add2.body.data[1].isDefault).toBe(true);

    const del = await request(app)
      .delete(`/api/auth/addresses/${add2.body.data[1]._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);
    expect(del.body.data.length).toBe(1);
  });
});
