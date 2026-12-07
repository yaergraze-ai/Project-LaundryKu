import express from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { User } from '../models/User.js';
import { OtpCode } from '../models/OtpCode.js';
import { LoginSession } from '../models/LoginSession.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { normalizePhone, isValidIndoPhone } from '../utils/phone.js';
import {
  validateStrongPassword,
  generateTotpSecret,
  buildTotpUri,
  verifyTotpCode,
  parseDeviceInfo,
} from '../utils/security.js';
import { sendOtpEmail } from '../services/mailService.js';
import { verifyGoogleIdToken } from '../services/googleAuthService.js';
import {
  requireAuth,
  signToken,
  signChallengeToken,
  verifyChallengeToken,
} from '../middleware/auth.js';

const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

function hashOtp(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

async function issueOtp({ email, name, purpose }) {
  const code = String(crypto.randomInt(100000, 1000000));
  await OtpCode.deleteMany({ email: email.toLowerCase(), purpose, usedAt: null });
  await OtpCode.create({
    email: email.toLowerCase(),
    codeHash: hashOtp(code),
    purpose,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });
  await sendOtpEmail({ email, name, code, purpose });
  return code;
}

async function verifyAndConsumeOtp({ email, code, purpose }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCode = String(code || '').trim();
  if (!cleanEmail || !/^\d{6}$/.test(cleanCode)) {
    return { ok: false, status: 400, message: 'Kode OTP 6 digit wajib diisi.' };
  }
  const otpDoc = await OtpCode.findOne({
    email: cleanEmail,
    purpose,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!otpDoc) {
    return {
      ok: false,
      status: 400,
      message: 'Kode verifikasi salah atau sudah kedaluwarsa. Silakan kirim ulang kode.',
    };
  }
  if (otpDoc.attempts >= 5) {
    return {
      ok: false,
      status: 429,
      message: 'Terlalu banyak percobaan salah. Silakan minta kode verifikasi baru.',
    };
  }
  if (otpDoc.codeHash !== hashOtp(cleanCode)) {
    otpDoc.attempts += 1;
    await otpDoc.save();
    return { ok: false, status: 400, message: 'Kode verifikasi yang Anda masukkan salah.' };
  }
  otpDoc.usedAt = new Date();
  await otpDoc.save();
  return { ok: true };
}

async function recordLoginSession(user, req) {
  try {
    const info = parseDeviceInfo(req);
    await LoginSession.create({
      userId: user._id,
      tokenVersion: user.tokenVersion || 0,
      deviceName: info.deviceName,
      platform: info.platform,
      ipAddress: info.ipAddress,
      lastActiveAt: new Date(),
    });
  } catch {
    // Non-blocking audit log
  }
}

export function createAuthRouter({ verifyGoogleToken = verifyGoogleIdToken } = {}) {
  const router = express.Router();

  const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    message: {
      sukses: false,
      pesan: 'Terlalu banyak percobaan masuk. Silakan tunggu beberapa menit lalu coba lagi.',
    },
  });

  router.use(
    ['/login', '/verify-otp', '/verify-2fa', '/resend-otp', '/forgot-password', '/reset-password'],
    authRateLimiter
  );

  router.post('/register', async (req, res, next) => {
    try {
      const { name, email, phone, password } = req.body || {};
      const cleanName = String(name || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      const normalizedPhone = normalizePhone(phone);

      if (!cleanName || !cleanEmail || !password) {
        return res.status(400).json({
          sukses: false,
          pesan: 'Nama lengkap, email, dan kata sandi wajib diisi.',
        });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({
          sukses: false,
          pesan: 'Format email tidak valid.',
        });
      }
      if (normalizedPhone && !isValidIndoPhone(normalizedPhone)) {
        return res.status(400).json({
          sukses: false,
          pesan: 'Nomor WhatsApp/HP harus diawali 08 atau +62 dengan 10–14 digit.',
        });
      }
      const pwCheck = validateStrongPassword(password);
      if (!pwCheck.valid) {
        return res.status(400).json({ sukses: false, pesan: pwCheck.message });
      }

      const existingEmail = await User.findOne({ email: cleanEmail });
      if (existingEmail) {
        return res.status(409).json({
          sukses: false,
          pesan: 'Email tersebut sudah terdaftar. Silakan masuk atau gunakan email lain.',
        });
      }

      if (normalizedPhone) {
        const existingPhone = await User.findOne({ phone: normalizedPhone });
        if (existingPhone) {
          return res.status(409).json({
            sukses: false,
            pesan: 'Nomor HP tersebut sudah digunakan oleh akun lain.',
          });
        }
      }

      const passwordHash = await bcrypt.hash(String(password), 10);
      const user = await User.create({
        name: cleanName,
        email: cleanEmail,
        phone: normalizedPhone || undefined,
        passwordHash,
        role: 'member',
        emailVerifiedAt: null,
      });

      await issueOtp({ email: user.email, name: user.name, purpose: 'register' });

      await ActivityLog.create({
        actorId: user._id,
        actorName: user.name,
        actorRole: user.role,
        action: 'auth.register',
        targetType: 'User',
        targetId: String(user._id),
        summary: `Registrasi akun baru (${user.email})`,
      });

      return res.status(201).json({
        sukses: true,
        data: user.toSafeJSON(),
        pesan: 'Pendaftaran berhasil. Kode verifikasi 6 digit telah dikirim ke email Anda.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/verify-otp', async (req, res, next) => {
    try {
      const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
      const code = String(req.body?.code || '').trim();

      if (!cleanEmail || !/^\d{6}$/.test(code)) {
        return res.status(400).json({
          sukses: false,
          pesan: 'Email dan kode OTP 6 digit wajib diisi.',
        });
      }

      const check = await verifyAndConsumeOtp({ email: cleanEmail, code, purpose: 'register' });
      if (!check.ok) {
        return res.status(check.status).json({ sukses: false, pesan: check.message });
      }

      const user = await User.findOne({ email: cleanEmail });
      if (!user) {
        return res.status(404).json({ sukses: false, pesan: 'Akun tidak ditemukan.' });
      }

      user.emailVerifiedAt = new Date();
      await user.save();

      await recordLoginSession(user, req);
      const token = signToken(user);
      return res.json({
        sukses: true,
        data: { token, user: user.toSafeJSON() },
        pesan: 'Email berhasil diverifikasi. Selamat datang di LaundryKu!',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/resend-otp', async (req, res, next) => {
    try {
      const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
      const allowedPurposes = ['register', 'reset_password', 'login_2fa'];
      const purpose = allowedPurposes.includes(req.body?.purpose) ? req.body.purpose : 'register';
      if (!cleanEmail) {
        return res.status(400).json({ sukses: false, pesan: 'Email wajib diisi.' });
      }

      const user = await User.findOne({ email: cleanEmail });
      if (!user) {
        return res.json({
          sukses: true,
          pesan: 'Jika email terdaftar, kode verifikasi baru telah dikirim.',
        });
      }

      await issueOtp({ email: user.email, name: user.name, purpose });
      return res.json({
        sukses: true,
        pesan: 'Kode verifikasi baru berhasil dikirim ke email Anda.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const rawIdentifier = String(req.body?.identifier || req.body?.email || '').trim();
      const password = String(req.body?.password || '');

      if (!rawIdentifier || !password) {
        return res.status(400).json({
          sukses: false,
          pesan: 'Email atau nomor HP serta kata sandi wajib diisi.',
        });
      }

      let user;
      if (rawIdentifier.includes('@')) {
        user = await User.findOne({ email: rawIdentifier.toLowerCase() });
      } else {
        const phone = normalizePhone(rawIdentifier);
        user = await User.findOne({ phone });
      }

      if (!user) {
        return res.status(401).json({
          sukses: false,
          pesan: 'Akun dengan email atau nomor HP tersebut belum terdaftar.',
        });
      }

      if (user.lockUntil && user.lockUntil > new Date()) {
        const minsLeft = Math.max(1, Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000));
        return res.status(423).json({
          sukses: false,
          pesan: `Akun dikunci sementara demi keamanan. Coba lagi dalam ${minsLeft} menit atau atur ulang kata sandi.`,
        });
      }

      if (!user.passwordHash) {
        return res.status(401).json({
          sukses: false,
          pesan: 'Akun ini terdaftar menggunakan Google. Silakan masuk dengan tombol Google.',
        });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
        if (user.failedLoginAttempts >= MAX_FAILED_LOGINS) {
          user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
          await user.save();
          return res.status(423).json({
            sukses: false,
            pesan: 'Terlalu banyak percobaan sandi salah. Akun dikunci 15 menit demi keamanan.',
          });
        }
        await user.save();
        return res.status(401).json({
          sukses: false,
          pesan: 'Kata sandi yang Anda masukkan salah.',
        });
      }

      if (!user.isActive) {
        return res.status(403).json({
          sukses: false,
          pesan: 'Akun Anda sedang dinonaktifkan.',
        });
      }

      if (user.failedLoginAttempts > 0 || user.lockUntil) {
        user.failedLoginAttempts = 0;
        user.lockUntil = null;
        await user.save();
      }

      if (!user.emailVerifiedAt) {
        const existingOtp = await OtpCode.findOne({
          email: user.email,
          purpose: 'register',
          usedAt: null,
          expiresAt: { $gt: new Date() },
        });
        if (!existingOtp) {
          await issueOtp({ email: user.email, name: user.name, purpose: 'register' });
        }
        return res.status(403).json({
          sukses: false,
          needsVerification: true,
          data: { email: user.email },
          pesan: 'Email Anda belum diverifikasi. Silakan masukkan kode OTP yang dikirim ke email Anda.',
        });
      }

      // 2FA challenge if enabled on user account
      if (user.twoFactor?.enabled && user.twoFactor?.method !== 'none') {
        const method = user.twoFactor.method;
        if (method === 'email') {
          await issueOtp({ email: user.email, name: user.name, purpose: 'login_2fa' });
        }
        const challengeToken = signChallengeToken(user, method);
        return res.json({
          sukses: true,
          requires2FA: true,
          data: {
            requires2FA: true,
            method,
            email: user.email,
            challengeToken,
          },
          pesan:
            method === 'totp'
              ? 'Masukkan kode 6 digit dari aplikasi Authenticator Anda.'
              : 'Kode verifikasi 2 langkah telah dikirim ke email Anda.',
        });
      }

      await recordLoginSession(user, req);
      const token = signToken(user);
      return res.json({
        sukses: true,
        data: { token, user: user.toSafeJSON() },
        pesan: 'Berhasil masuk ke LaundryKu.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/verify-2fa', async (req, res, next) => {
    try {
      const challengeToken = String(req.body?.challengeToken || '').trim();
      const code = String(req.body?.code || '').trim();
      if (!challengeToken || !/^\d{6}$/.test(code)) {
        return res.status(400).json({ sukses: false, pesan: 'Token sesi dan kode 6 digit wajib diisi.' });
      }

      let payload;
      try {
        payload = verifyChallengeToken(challengeToken);
      } catch {
        return res.status(401).json({ sukses: false, pesan: 'Sesi verifikasi 2 langkah kedaluwarsa. Silakan masuk ulang.' });
      }

      const user = await User.findById(payload.sub);
      if (!user || !user.isActive) {
        return res.status(401).json({ sukses: false, pesan: 'Akun tidak ditemukan atau dinonaktifkan.' });
      }

      if (payload.method === 'totp') {
        if (!verifyTotpCode(user.twoFactor?.totpSecret, code)) {
          return res.status(400).json({ sukses: false, pesan: 'Kode Authenticator tidak sesuai atau sudah kedaluwarsa.' });
        }
      } else {
        const check = await verifyAndConsumeOtp({ email: user.email, code, purpose: 'login_2fa' });
        if (!check.ok) {
          return res.status(check.status).json({ sukses: false, pesan: check.message });
        }
      }

      await recordLoginSession(user, req);
      const token = signToken(user);
      return res.json({
        sukses: true,
        data: { token, user: user.toSafeJSON() },
        pesan: 'Verifikasi 2 langkah berhasil. Selamat datang kembali!',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/google', async (req, res, next) => {
    try {
      const idToken = req.body?.idToken || req.body?.credential;
      if (!idToken) {
        return res.status(400).json({ sukses: false, pesan: 'Token Google tidak ditemukan.' });
      }

      let payload;
      try {
        payload = await verifyGoogleToken(idToken);
      } catch (err) {
        return res.status(401).json({ sukses: false, pesan: err.message || 'Verifikasi akun Google gagal.' });
      }

      if (!payload?.email || !payload?.email_verified) {
        return res.status(401).json({ sukses: false, pesan: 'Email akun Google belum terverifikasi.' });
      }

      const cleanEmail = String(payload.email).toLowerCase();
      let user = await User.findOne({
        $or: [{ googleId: payload.sub }, { email: cleanEmail }],
      });

      if (user) {
        if (!user.isActive) {
          return res.status(403).json({ sukses: false, pesan: 'Akun Anda sedang dinonaktifkan.' });
        }
        let changed = false;
        if (!user.googleId) {
          user.googleId = payload.sub;
          changed = true;
        }
        if (!user.emailVerifiedAt) {
          user.emailVerifiedAt = new Date();
          changed = true;
        }
        if (!user.avatarUrl && payload.picture) {
          user.avatarUrl = payload.picture;
          changed = true;
        }
        if (changed) await user.save();
      } else {
        user = await User.create({
          name: payload.name || cleanEmail.split('@')[0],
          email: cleanEmail,
          googleId: payload.sub,
          avatarUrl: payload.picture || '',
          role: 'member',
          emailVerifiedAt: new Date(),
        });
      }

      await recordLoginSession(user, req);
      const token = signToken(user);
      return res.json({
        sukses: true,
        data: { token, user: user.toSafeJSON() },
        pesan: 'Berhasil masuk dengan akun Google.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/forgot-password', async (req, res, next) => {
    try {
      const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
      if (!cleanEmail) {
        return res.status(400).json({ sukses: false, pesan: 'Email wajib diisi.' });
      }
      const user = await User.findOne({ email: cleanEmail });
      if (user) {
        await issueOtp({ email: user.email, name: user.name, purpose: 'reset_password' });
      }
      return res.json({
        sukses: true,
        pesan: 'Jika email terdaftar, kode atur ulang kata sandi telah dikirim ke email Anda.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/reset-password', async (req, res, next) => {
    try {
      const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
      const code = String(req.body?.code || '').trim();
      const newPassword = String(req.body?.newPassword || '');

      const pwCheck = validateStrongPassword(newPassword);
      if (!cleanEmail || !/^\d{6}$/.test(code) || !pwCheck.valid) {
        return res.status(400).json({
          sukses: false,
          pesan: !pwCheck.valid ? pwCheck.message : 'Email, kode OTP 6 digit, dan kata sandi baru wajib diisi.',
        });
      }

      const check = await verifyAndConsumeOtp({ email: cleanEmail, code, purpose: 'reset_password' });
      if (!check.ok) {
        return res.status(check.status).json({ sukses: false, pesan: check.message });
      }

      const user = await User.findOne({ email: cleanEmail });
      if (!user) {
        return res.status(404).json({ sukses: false, pesan: 'Akun tidak ditemukan.' });
      }

      user.passwordHash = await bcrypt.hash(newPassword, 10);
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      if (!user.emailVerifiedAt) user.emailVerifiedAt = new Date();
      await user.save();

      await LoginSession.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });

      return res.json({
        sukses: true,
        pesan: 'Kata sandi berhasil diperbarui dan semua sesi lama telah dikeluarkan. Silakan masuk kembali.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', requireAuth, async (req, res) => {
    return res.json({
      sukses: true,
      data: req.user.toSafeJSON(),
      pesan: 'Profil akun berhasil dimuat.',
    });
  });

  // Request OTP before a Google-only account sets a password for the first time
  router.post('/request-set-password-otp', requireAuth, async (req, res, next) => {
    try {
      await issueOtp({ email: req.user.email, name: req.user.name, purpose: 'set_password' });
      return res.json({
        sukses: true,
        pesan: `Kode verifikasi 6 digit telah dikirim ke ${req.user.email}.`,
      });
    } catch (err) {
      next(err);
    }
  });

  router.put('/profile', requireAuth, async (req, res, next) => {
    try {
      const {
        name,
        phone,
        avatarUrl,
        preferences,
        courierAvailable,
        currentPassword,
        newPassword,
        setPasswordOtp,
      } = req.body || {};
      const user = req.user;
      let freshToken = null;

      if (name !== undefined && String(name).trim()) {
        user.name = String(name).trim();
      }

      if (avatarUrl !== undefined) {
        const cleanAvatar = String(avatarUrl || '').trim();
        if (cleanAvatar.length > 260000) {
          return res.status(400).json({ sukses: false, pesan: 'Ukuran foto profil maksimal 200 KB.' });
        }
        if (cleanAvatar && !/^https?:\/\//i.test(cleanAvatar) && !/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(cleanAvatar)) {
          return res.status(400).json({ sukses: false, pesan: 'Format foto profil tidak valid.' });
        }
        user.avatarUrl = cleanAvatar;
      }

      if (preferences && typeof preferences === 'object') {
        user.preferences = {
          scent: String(preferences.scent || user.preferences?.scent || 'Sakura Lembut').trim().slice(0, 40),
          orderNotif:
            preferences.orderNotif !== undefined
              ? Boolean(preferences.orderNotif)
              : user.preferences?.orderNotif !== false,
          promoNotif:
            preferences.promoNotif !== undefined
              ? Boolean(preferences.promoNotif)
              : user.preferences?.promoNotif !== false,
        };
      }

      if (courierAvailable !== undefined && user.role === 'kurir') {
        user.courierAvailable = Boolean(courierAvailable);
      }

      if (phone !== undefined) {
        const norm = normalizePhone(phone);
        if (norm) {
          if (!isValidIndoPhone(norm)) {
            return res.status(400).json({
              sukses: false,
              pesan: 'Nomor HP harus diawali 08 atau +62 dengan 10–14 digit.',
            });
          }
          const clash = await User.findOne({ phone: norm, _id: { $ne: user._id } });
          if (clash) {
            return res.status(409).json({
              sukses: false,
              pesan: 'Nomor HP tersebut sudah dipakai akun lain.',
            });
          }
          user.phone = norm;
        }
      }

      if (newPassword) {
        const pwCheck = validateStrongPassword(newPassword);
        if (!pwCheck.valid) {
          return res.status(400).json({ sukses: false, pesan: pwCheck.message });
        }
        if (user.passwordHash) {
          const valid = await bcrypt.compare(String(currentPassword || ''), user.passwordHash);
          if (!valid) {
            return res.status(400).json({
              sukses: false,
              pesan: 'Kata sandi saat ini tidak sesuai.',
            });
          }
        } else {
          // Account registered via Google without password must verify OTP first
          const otpCheck = await verifyAndConsumeOtp({
            email: user.email,
            code: setPasswordOtp,
            purpose: 'set_password',
          });
          if (!otpCheck.ok) {
            return res.status(otpCheck.status).json({
              sukses: false,
              pesan: 'Masukkan kode OTP dari email Anda sebelum membuat kata sandi baru.',
            });
          }
        }
        user.passwordHash = await bcrypt.hash(String(newPassword), 10);
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await LoginSession.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
        await user.save();
        await recordLoginSession(user, req);
        freshToken = signToken(user);
      } else {
        await user.save();
      }

      return res.json({
        sukses: true,
        data: user.toSafeJSON(),
        ...(freshToken ? { token: freshToken } : {}),
        pesan: freshToken
          ? 'Kata sandi diperbarui. Perangkat lain telah dikeluarkan secara otomatis.'
          : 'Profil berhasil diperbarui.',
      });
    } catch (err) {
      next(err);
    }
  });

  // Active Sessions & Logout All Devices
  router.get('/sessions', requireAuth, async (req, res, next) => {
    try {
      const sessions = await LoginSession.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean();
      return res.json({
        sukses: true,
        jumlah: sessions.length,
        data: sessions.map((s) => ({
          ...s,
          isCurrentVersion: !s.revokedAt && (s.tokenVersion || 0) === (req.user.tokenVersion || 0),
        })),
        pesan: 'Riwayat sesi login berhasil dimuat.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout-all', requireAuth, async (req, res, next) => {
    try {
      const keepCurrent = Boolean(req.body?.keepCurrent);
      const user = req.user;
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      await user.save();
      await LoginSession.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });

      let newToken = null;
      if (keepCurrent) {
        await recordLoginSession(user, req);
        newToken = signToken(user);
      }

      return res.json({
        sukses: true,
        data: { token: newToken, user: user.toSafeJSON() },
        pesan: keepCurrent
          ? 'Semua perangkat lain telah dikeluarkan.'
          : 'Anda telah keluar dari semua perangkat.',
      });
    } catch (err) {
      next(err);
    }
  });

  // 2FA: Email OTP & Authenticator App (TOTP)
  router.post('/2fa/totp/setup', requireAuth, async (req, res, next) => {
    try {
      const secret = generateTotpSecret();
      req.user.twoFactor = {
        ...(req.user.twoFactor?.toObject?.() || req.user.twoFactor || {}),
        pendingTotpSecret: secret,
      };
      await req.user.save();
      const otpauthUrl = buildTotpUri({ email: req.user.email, secret, issuer: 'LaundryKu' });
      return res.json({
        sukses: true,
        data: { secret, otpauthUrl },
        pesan: 'Pindai kode QR menggunakan aplikasi Authenticator lalu masukkan kode 6 digit.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/2fa/totp/enable', requireAuth, async (req, res, next) => {
    try {
      const code = String(req.body?.code || '').trim();
      const pending = req.user.twoFactor?.pendingTotpSecret;
      if (!pending) {
        return res.status(400).json({ sukses: false, pesan: 'Silakan mulai pengaturan Authenticator terlebih dahulu.' });
      }
      if (!verifyTotpCode(pending, code)) {
        return res.status(400).json({ sukses: false, pesan: 'Kode 6 digit Authenticator tidak cocok.' });
      }
      req.user.twoFactor = {
        enabled: true,
        method: 'totp',
        totpSecret: pending,
        pendingTotpSecret: null,
      };
      await req.user.save();
      return res.json({
        sukses: true,
        data: req.user.toSafeJSON(),
        pesan: 'Verifikasi 2 langkah via Authenticator berhasil diaktifkan.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/2fa/email/enable', requireAuth, async (req, res, next) => {
    try {
      req.user.twoFactor = {
        enabled: true,
        method: 'email',
        totpSecret: null,
        pendingTotpSecret: null,
      };
      await req.user.save();
      return res.json({
        sukses: true,
        data: req.user.toSafeJSON(),
        pesan: 'Verifikasi 2 langkah via OTP Email berhasil diaktifkan.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/2fa/disable', requireAuth, async (req, res, next) => {
    try {
      const { currentPassword } = req.body || {};
      if (req.user.passwordHash) {
        const ok = await bcrypt.compare(String(currentPassword || ''), req.user.passwordHash);
        if (!ok) {
          return res.status(400).json({ sukses: false, pesan: 'Masukkan kata sandi saat ini untuk menonaktifkan 2FA.' });
        }
      }
      req.user.twoFactor = {
        enabled: false,
        method: 'none',
        totpSecret: null,
        pendingTotpSecret: null,
      };
      await req.user.save();
      return res.json({
        sukses: true,
        data: req.user.toSafeJSON(),
        pesan: 'Verifikasi 2 langkah telah dinonaktifkan.',
      });
    } catch (err) {
      next(err);
    }
  });

  // Change Email with OTP confirmation
  router.post('/change-email/request', requireAuth, async (req, res, next) => {
    try {
      const newEmail = String(req.body?.newEmail || '').trim().toLowerCase();
      if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        return res.status(400).json({ sukses: false, pesan: 'Format email baru tidak valid.' });
      }
      if (newEmail === req.user.email) {
        return res.status(400).json({ sukses: false, pesan: 'Email baru sama dengan email saat ini.' });
      }
      const clash = await User.findOne({ email: newEmail });
      if (clash) {
        return res.status(409).json({ sukses: false, pesan: 'Email tersebut sudah terdaftar pada akun lain.' });
      }
      await issueOtp({ email: newEmail, name: req.user.name, purpose: 'change_email' });
      return res.json({
        sukses: true,
        pesan: `Kode verifikasi 6 digit telah dikirim ke ${newEmail}.`,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/change-email/confirm', requireAuth, async (req, res, next) => {
    try {
      const newEmail = String(req.body?.newEmail || '').trim().toLowerCase();
      const code = String(req.body?.code || '').trim();
      const check = await verifyAndConsumeOtp({ email: newEmail, code, purpose: 'change_email' });
      if (!check.ok) {
        return res.status(check.status).json({ sukses: false, pesan: check.message });
      }
      const clash = await User.findOne({ email: newEmail, _id: { $ne: req.user._id } });
      if (clash) {
        return res.status(409).json({ sukses: false, pesan: 'Email tersebut sudah digunakan akun lain.' });
      }
      req.user.email = newEmail;
      req.user.emailVerifiedAt = new Date();
      await req.user.save();
      return res.json({
        sukses: true,
        data: req.user.toSafeJSON(),
        pesan: 'Alamat email berhasil diperbarui.',
      });
    } catch (err) {
      next(err);
    }
  });

  // Self-service account deactivation
  router.post('/deactivate', requireAuth, async (req, res, next) => {
    try {
      const { password, confirmText } = req.body || {};
      if (req.user.passwordHash) {
        const ok = await bcrypt.compare(String(password || ''), req.user.passwordHash);
        if (!ok) {
          return res.status(400).json({ sukses: false, pesan: 'Kata sandi tidak sesuai.' });
        }
      } else if (String(confirmText || '').trim().toUpperCase() !== 'NONAKTIFKAN') {
        return res.status(400).json({ sukses: false, pesan: 'Ketik NONAKTIFKAN untuk mengonfirmasi.' });
      }

      req.user.isActive = false;
      req.user.tokenVersion = (req.user.tokenVersion || 0) + 1;
      await req.user.save();
      await LoginSession.updateMany({ userId: req.user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });

      return res.json({
        sukses: true,
        pesan: 'Akun Anda telah dinonaktifkan. Hubungi outlet jika ingin mengaktifkan kembali.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/addresses', requireAuth, (req, res) => {
    return res.json({
      sukses: true,
      jumlah: req.user.addresses.length,
      data: req.user.addresses,
      pesan: 'Daftar alamat berhasil dimuat.',
    });
  });

  router.post('/addresses', requireAuth, async (req, res, next) => {
    try {
      const { label, recipientName, phone, fullAddress, district, notes, isDefault } = req.body || {};
      if (!label || !recipientName || !fullAddress) {
        return res.status(400).json({
          sukses: false,
          pesan: 'Label, nama penerima, dan alamat lengkap wajib diisi.',
        });
      }

      const user = req.user;
      const shouldBeDefault = Boolean(isDefault) || user.addresses.length === 0;
      if (shouldBeDefault) {
        user.addresses.forEach((a) => {
          a.isDefault = false;
        });
      }

      user.addresses.push({
        label: String(label).trim(),
        recipientName: String(recipientName).trim(),
        phone: normalizePhone(phone || user.phone || '081200000000'),
        fullAddress: String(fullAddress).trim(),
        district: String(district || 'Cirebon').trim(),
        notes: String(notes || '').trim(),
        lat: req.body?.lat !== undefined ? Number(req.body.lat) : -6.732023,
        lng: req.body?.lng !== undefined ? Number(req.body.lng) : 108.552316,
        isDefault: shouldBeDefault,
      });

      await user.save();
      return res.status(201).json({
        sukses: true,
        jumlah: user.addresses.length,
        data: user.addresses,
        pesan: 'Alamat baru berhasil disimpan.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.put('/addresses/:addressId', requireAuth, async (req, res, next) => {
    try {
      const { addressId } = req.params;
      if (!mongoose.isValidObjectId(addressId)) {
        return res.status(400).json({ sukses: false, pesan: 'ID alamat tidak valid.' });
      }
      const user = req.user;
      const target = user.addresses.id(addressId);
      if (!target) {
        return res.status(404).json({ sukses: false, pesan: 'Alamat tidak ditemukan.' });
      }

      const { label, recipientName, phone, fullAddress, district, notes, isDefault } = req.body || {};
      if (label !== undefined) target.label = String(label).trim();
      if (recipientName !== undefined) target.recipientName = String(recipientName).trim();
      if (phone !== undefined) target.phone = normalizePhone(phone);
      if (fullAddress !== undefined) target.fullAddress = String(fullAddress).trim();
      if (district !== undefined) target.district = String(district).trim();
      if (notes !== undefined) target.notes = String(notes).trim();
      if (isDefault) {
        user.addresses.forEach((a) => {
          a.isDefault = String(a._id) === String(addressId);
        });
      }

      await user.save();
      return res.json({
        sukses: true,
        jumlah: user.addresses.length,
        data: user.addresses,
        pesan: 'Alamat berhasil diperbarui.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/addresses/:addressId', requireAuth, async (req, res, next) => {
    try {
      const { addressId } = req.params;
      if (!mongoose.isValidObjectId(addressId)) {
        return res.status(400).json({ sukses: false, pesan: 'ID alamat tidak valid.' });
      }
      const user = req.user;
      const target = user.addresses.id(addressId);
      if (!target) {
        return res.status(404).json({ sukses: false, pesan: 'Alamat tidak ditemukan.' });
      }

      const wasDefault = target.isDefault;
      target.deleteOne();
      if (wasDefault && user.addresses.length > 0) {
        user.addresses[0].isDefault = true;
      }

      await user.save();
      return res.json({
        sukses: true,
        jumlah: user.addresses.length,
        data: user.addresses,
        pesan: 'Alamat berhasil dihapus.',
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export const authRouter = createAuthRouter();
