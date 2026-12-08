import express from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { User } from '../models/User.js';
import { OtpCode } from '../models/OtpCode.js';
import { LoginSession } from '../models/LoginSession.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { AppError } from '../middleware/errorHandler.js';
import { normalizePhone, isValidIndoPhone } from '../utils/phone.js';
import { validateStrongPassword, verifyTotpCode, parseDeviceInfo } from '../utils/security.js';
import { sendOtpEmail } from '../services/mailService.js';
import { verifyGoogleIdToken } from '../services/googleAuthService.js';
import { signToken, signChallengeToken, verifyChallengeToken } from '../middleware/auth.js';
import { registerAccountSecurityRoutes } from './accountSecurity.js';
import { registerAddressRoutes } from './addresses.js';

const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;

function hashOtp(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

async function issueOtp({ email, name, purpose }) {
  const cleanEmail = email.toLowerCase();
  const recent = await OtpCode.findOne({
    email: cleanEmail,
    purpose,
    usedAt: null,
    createdAt: { $gt: new Date(Date.now() - OTP_COOLDOWN_MS) },
  }).lean();
  if (recent) {
    const waitSec = Math.max(1, Math.ceil((recent.createdAt.getTime() + OTP_COOLDOWN_MS - Date.now()) / 1000));
    throw new AppError(`Mohon tunggu ${waitSec} detik sebelum meminta kode OTP baru.`, 429);
  }

  const code = String(crypto.randomInt(100000, 1000000));
  await OtpCode.deleteMany({ email: cleanEmail, purpose, usedAt: null });
  await OtpCode.create({
    email: cleanEmail,
    codeHash: hashOtp(code),
    purpose,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });
  await sendOtpEmail({ email: cleanEmail, name, code, purpose });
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
    await OtpCode.findOneAndUpdate(
      { _id: otpDoc._id, usedAt: null },
      { $inc: { attempts: 1 } }
    );
    return { ok: false, status: 400, message: 'Kode verifikasi yang Anda masukkan salah.' };
  }
  const claimed = await OtpCode.findOneAndUpdate(
    { _id: otpDoc._id, usedAt: null, attempts: { $lt: 5 } },
    { $set: { usedAt: new Date() } },
    { new: true }
  );
  if (!claimed) {
    return {
      ok: false,
      status: 400,
      message: 'Kode verifikasi sudah digunakan atau terlalu banyak percobaan salah.',
    };
  }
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
    [
      '/register',
      '/login',
      '/google',
      '/verify-otp',
      '/verify-2fa',
      '/resend-otp',
      '/forgot-password',
      '/reset-password',
      '/change-email/request',
      '/change-email/confirm',
      '/request-set-password-otp',
      '/2fa/disable/request-otp',
    ],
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

      if (user.twoFactorLockUntil && user.twoFactorLockUntil > new Date()) {
        const minsLeft = Math.max(1, Math.ceil((user.twoFactorLockUntil.getTime() - Date.now()) / 60000));
        return res.status(423).json({
          sukses: false,
          pesan: `Verifikasi 2 langkah dikunci sementara karena terlalu banyak percobaan salah. Coba lagi dalam ${minsLeft} menit.`,
        });
      }

      if (payload.method === 'totp') {
        if (!verifyTotpCode(user.twoFactor?.totpSecret, code)) {
          const updated = await User.findByIdAndUpdate(
            user._id,
            { $inc: { twoFactorFailedAttempts: 1 } },
            { new: true }
          );
          if ((updated?.twoFactorFailedAttempts || 0) >= MAX_FAILED_LOGINS) {
            await User.updateOne(
              { _id: user._id },
              { $set: { twoFactorLockUntil: new Date(Date.now() + LOCK_DURATION_MS) } }
            );
            return res.status(423).json({
              sukses: false,
              pesan: 'Terlalu banyak kode Authenticator salah. Verifikasi 2 langkah dikunci 15 menit.',
            });
          }
          return res.status(400).json({ sukses: false, pesan: 'Kode Authenticator tidak sesuai atau sudah kedaluwarsa.' });
        }
      } else {
        const check = await verifyAndConsumeOtp({ email: user.email, code, purpose: 'login_2fa' });
        if (!check.ok) {
          return res.status(check.status).json({ sukses: false, pesan: check.message });
        }
      }

      if (user.twoFactorFailedAttempts > 0 || user.twoFactorLockUntil) {
        await User.updateOne(
          { _id: user._id },
          { $set: { twoFactorFailedAttempts: 0, twoFactorLockUntil: null } }
        );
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

  registerAccountSecurityRoutes(router, { issueOtp, verifyAndConsumeOtp, recordLoginSession });
  registerAddressRoutes(router);

  return router;
}

export const authRouter = createAuthRouter();
