import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { createAuthRouter } from '../routes/auth.js';
import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { getLastSentOtp, clearSentOtps } from '../services/mailService.js';
import {
  toFonnteTarget,
  sendWhatsAppMessage,
  sendOtpWhatsApp,
  getLastSentWhatsApp,
  clearSentWhatsApp,
} from '../services/whatsappService.js';
import { safeNotifyMember } from '../services/orderService.js';
import { generateTotpSecret, computeTotpCode } from '../utils/security.js';
import { seedDatabase } from '../seed/seed.js';
import { startTestDB, stopTestDB, clearTestDB } from './testHelper.js';

let app;
let waCalls = [];

beforeAll(async () => {
  await startTestDB();
  process.env.JWT_SECRET = 'test-secret-key-whatsapp-fonnte';
  const authRouter = createAuthRouter({
    whatsappSender: async (payload) => {
      waCalls.push(payload);
      return sendOtpWhatsApp(payload);
    },
  });
  app = createApp({ auth: authRouter });
});

afterAll(async () => {
  await stopTestDB();
});

beforeEach(async () => {
  waCalls = [];
  clearSentOtps();
  clearSentWhatsApp();
  await clearTestDB();
  await seedDatabase();
});

describe('Fonnte WhatsApp Gateway & Passwordless OTP Login', () => {
  test('toFonnteTarget normalizes Indonesian numbers and handles Fonnte API headers/errors gracefully', async () => {
    expect(toFonnteTarget('0812-3456-7890')).toBe('6281234567890');
    expect(toFonnteTarget('+62 812 9988 7766')).toBe('6281299887766');
    expect(toFonnteTarget('81234567890')).toBe('6281234567890');
    expect(toFonnteTarget('12345')).toBe('');

    process.env.WHATSAPP_ENABLED = 'true';
    process.env.WHATSAPP_API_URL = 'https://api.fonnte.com/send';
    process.env.WHATSAPP_API_TOKEN = 'fonnte-mock-token-123';

    let captured = null;
    const okRes = await sendWhatsAppMessage({
      phone: '081234567890',
      message: 'Halo tes OTP',
      httpClient: async (url, opts) => {
        captured = { url, opts };
        return { ok: true, json: async () => ({ status: true, id: ['msg1'] }) };
      },
    });
    expect(okRes.delivered).toBe(true);
    expect(captured.url).toBe('https://api.fonnte.com/send');
    expect(captured.opts.headers.Authorization).toBe('fonnte-mock-token-123');
    expect(captured.opts.body).toContain('target=6281234567890');

    const failRes = await sendWhatsAppMessage({
      phone: '081234567890',
      message: 'Gagal',
      httpClient: async () => ({ ok: true, json: async () => ({ status: false, reason: 'invalid token' }) }),
    });
    expect(failRes.delivered).toBe(false);
    expect(failRes.mode).toBe('error');

    const netErr = await sendWhatsAppMessage({
      phone: '081234567890',
      message: 'Timeout',
      httpClient: async () => {
        throw new Error('ECONNREFUSED');
      },
    });
    expect(netErr.delivered).toBe(false);
    expect(netErr.reason).toContain('ECONNREFUSED');
  });

  test('register & login-otp via Phone Number (08 / +62) enforce cooldown, lockout, and TOTP 2FA', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Wulan Sari',
      email: 'wulan@example.com',
      phone: '+6281399001122',
      password: 'WulanPass2026!',
    });
    expect(regRes.status).toBe(201);
    expect(waCalls.some((c) => c.purpose === 'register' && c.phone === '081399001122')).toBe(true);
    const regWa = getLastSentWhatsApp('081399001122');
    expect(regWa?.message).toContain(getLastSentOtp('wulan@example.com'));

    // Verify registration first
    const verifyReg = await request(app).post('/api/auth/verify-otp').send({
      email: 'wulan@example.com',
      code: getLastSentOtp('wulan@example.com'),
    });
    expect(verifyReg.status).toBe(200);

    // Passwordless login OTP request via phone number
    const reqOtp = await request(app).post('/api/auth/login-otp/request').send({
      identifier: '081399001122',
    });
    expect(reqOtp.status).toBe(200);
    expect(reqOtp.body.data.channels.whatsapp).toBe(true);
    expect(reqOtp.body.data.channels.email).toBe(true);
    const loginOtpCode = getLastSentOtp('wulan@example.com');
    expect(getLastSentWhatsApp('6281399001122')?.message).toContain(loginOtpCode);

    // Cooldown 60s returns 429
    const spamOtp = await request(app).post('/api/auth/login-otp/request').send({
      identifier: '+6281399001122',
    });
    expect(spamOtp.status).toBe(429);

    // 5 wrong attempts triggers 429 lockout
    for (let i = 0; i < 5; i += 1) {
      await request(app).post('/api/auth/login-otp/verify').send({
        identifier: '081399001122',
        code: '000001',
      });
    }
    const lockedTry = await request(app).post('/api/auth/login-otp/verify').send({
      identifier: '081399001122',
      code: loginOtpCode,
    });
    expect(lockedTry.status).toBe(429);

    // Clear recent OTP lock for fresh valid verify test (bypass cooldown cleanly via direct user query)
    const { OtpCode } = await import('../models/OtpCode.js');
    await OtpCode.deleteMany({ email: 'wulan@example.com', purpose: 'login_otp' });

    const reqOtp2 = await request(app).post('/api/auth/login-otp/request').send({
      identifier: '+6281399001122',
    });
    expect(reqOtp2.status).toBe(200);
    const validOtp = getLastSentOtp('wulan@example.com');

    const okLogin = await request(app).post('/api/auth/login-otp/verify').send({
      identifier: '+6281399001122',
      code: validOtp,
    });
    expect(okLogin.status).toBe(200);
    expect(okLogin.body.data.token).toBeTruthy();

    // If TOTP 2FA is enabled, OTP login must still demand Authenticator challenge
    const secret = generateTotpSecret();
    await User.updateOne(
      { email: 'wulan@example.com' },
      { $set: { twoFactor: { enabled: true, method: 'totp', totpSecret: secret } } }
    );
    await OtpCode.deleteMany({ email: 'wulan@example.com', purpose: 'login_otp' });
    await request(app).post('/api/auth/login-otp/request').send({ identifier: '081399001122' });
    const otp3 = getLastSentOtp('wulan@example.com');
    const step2 = await request(app).post('/api/auth/login-otp/verify').send({
      identifier: '081399001122',
      code: otp3,
    });
    expect(step2.status).toBe(200);
    expect(step2.body.requires2FA).toBe(true);
    expect(step2.body.data.method).toBe('totp');

    const totpOk = await request(app).post('/api/auth/verify-2fa').send({
      challengeToken: step2.body.data.challengeToken,
      code: computeTotpCode(secret),
    });
    expect(totpOk.status).toBe(200);
    expect(totpOk.body.data.token).toBeTruthy();
  });

  test('forgot-password & reset-password work via Phone Number and send OTP to WhatsApp', async () => {
    const member = await User.findOne({ email: 'member@laundryku.id' });
    expect(member?.phone).toBeTruthy();

    const forgot = await request(app).post('/api/auth/forgot-password').send({
      identifier: member.phone,
    });
    expect(forgot.status).toBe(200);

    const code = getLastSentOtp('member@laundryku.id');
    expect(code).toMatch(/^\d{6}$/);
    expect(getLastSentWhatsApp(member.phone)?.message).toContain(code);

    const reset = await request(app).post('/api/auth/reset-password').send({
      identifier: member.phone,
      code,
      newPassword: 'ResetViaWa2026!',
    });
    expect(reset.status).toBe(200);

    const loginNew = await request(app).post('/api/auth/login').send({
      identifier: member.phone,
      password: 'ResetViaWa2026!',
    });
    expect(loginNew.status).toBe(200);
  });

  test('safeNotifyMember delivers WhatsApp order updates respecting orderNotif preference & walk-in guard', async () => {
    const member = await User.findOne({ email: 'member@laundryku.id' });
    const order = await Order.findOne({ memberId: member._id });

    await safeNotifyMember({
      order,
      title: 'Cucian Sedang Dicuci',
      message: 'Pesanan Anda sedang diproses mesin cuci outlet.',
    });
    const sent = getLastSentWhatsApp(member.phone);
    expect(sent?.message).toContain(order.ticketCode);
    expect(sent?.message).toContain('Cucian Sedang Dicuci');

    // Respect opt-out preference
    clearSentWhatsApp();
    await User.updateOne({ _id: member._id }, { $set: { 'preferences.orderNotif': false } });
    await safeNotifyMember({
      order,
      title: 'Siap Diantar',
      message: 'Cucian selesai.',
    });
    expect(getLastSentWhatsApp(member.phone)).toBeNull();

    // Walk-in guest without memberId must never fail
    const walkInRes = await safeNotifyMember({
      order: { _id: order._id, memberId: null, customerPhone: '081200001111', ticketCode: 'LDR-TEST' },
      title: 'Walk-in',
      message: 'Test',
    });
    expect(walkInRes).toBeNull();
  });
});
