import express from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { User } from '../models/User.js';
import { OtpCode } from '../models/OtpCode.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { normalizePhone, isValidIndoPhone } from '../utils/phone.js';
import { sendOtpEmail } from '../services/mailService.js';
import { verifyGoogleIdToken } from '../services/googleAuthService.js';
import { requireAuth, signToken } from '../middleware/auth.js';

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
      pesan: 'Terlalu banyak percobaan autentikasi. Silakan tunggu beberapa menit lalu coba lagi.',
    },
  });

  router.use(['/login', '/verify-otp', '/resend-otp', '/forgot-password', '/reset-password'], authRateLimiter);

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
      if (String(password).length < 8) {
        return res.status(400).json({
          sukses: false,
          pesan: 'Kata sandi minimal terdiri dari 8 karakter.',
        });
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

      const otpDoc = await OtpCode.findOne({
        email: cleanEmail,
        purpose: 'register',
        usedAt: null,
        expiresAt: { $gt: new Date() },
      }).sort({ createdAt: -1 });

      if (!otpDoc) {
        return res.status(400).json({
          sukses: false,
          pesan: 'Kode OTP tidak ditemukan atau sudah kedaluwarsa. Silakan kirim ulang kode.',
        });
      }

      if (otpDoc.attempts >= 5) {
        return res.status(429).json({
          sukses: false,
          pesan: 'Terlalu banyak percobaan salah. Silakan minta kode OTP baru.',
        });
      }

      if (otpDoc.codeHash !== hashOtp(code)) {
        otpDoc.attempts += 1;
        await otpDoc.save();
        return res.status(400).json({
          sukses: false,
          pesan: 'Kode OTP yang Anda masukkan salah.',
        });
      }

      const user = await User.findOne({ email: cleanEmail });
      if (!user) {
        return res.status(404).json({
          sukses: false,
          pesan: 'Akun tidak ditemukan.',
        });
      }

      otpDoc.usedAt = new Date();
      await otpDoc.save();

      user.emailVerifiedAt = new Date();
      await user.save();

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
      const purpose = req.body?.purpose === 'reset_password' ? 'reset_password' : 'register';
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
        pesan: 'Kode OTP baru berhasil dikirim ke email Anda.',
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

      if (!user.passwordHash) {
        return res.status(401).json({
          sukses: false,
          pesan: 'Akun ini terdaftar menggunakan Google. Silakan masuk dengan tombol Google.',
        });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({
          sukses: false,
          pesan: 'Kata sandi yang Anda masukkan salah.',
        });
      }

      if (!user.isActive) {
        return res.status(403).json({
          sukses: false,
          pesan: 'Akun Anda sedang dinonaktifkan oleh administrator.',
        });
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

  router.post('/google', async (req, res, next) => {
    try {
      const idToken = req.body?.idToken || req.body?.credential;
      if (!idToken) {
        return res.status(400).json({
          sukses: false,
          pesan: 'Token Google tidak ditemukan.',
        });
      }

      let payload;
      try {
        payload = await verifyGoogleToken(idToken);
      } catch (err) {
        return res.status(401).json({
          sukses: false,
          pesan: err.message || 'Verifikasi akun Google gagal.',
        });
      }

      if (!payload?.email || !payload?.email_verified) {
        return res.status(401).json({
          sukses: false,
          pesan: 'Email akun Google belum terverifikasi.',
        });
      }

      const cleanEmail = String(payload.email).toLowerCase();
      let user = await User.findOne({
        $or: [{ googleId: payload.sub }, { email: cleanEmail }],
      });

      if (user) {
        if (!user.isActive) {
          return res.status(403).json({
            sukses: false,
            pesan: 'Akun Anda sedang dinonaktifkan oleh administrator.',
          });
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
        if (changed) await user.save();
      } else {
        user = await User.create({
          name: payload.name || cleanEmail.split('@')[0],
          email: cleanEmail,
          googleId: payload.sub,
          role: 'member',
          emailVerifiedAt: new Date(),
        });
      }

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

      if (!cleanEmail || !/^\d{6}$/.test(code) || newPassword.length < 8) {
        return res.status(400).json({
          sukses: false,
          pesan: 'Email, kode OTP 6 digit, dan kata sandi baru (minimal 8 karakter) wajib diisi.',
        });
      }

      const otpDoc = await OtpCode.findOne({
        email: cleanEmail,
        purpose: 'reset_password',
        usedAt: null,
        expiresAt: { $gt: new Date() },
      }).sort({ createdAt: -1 });

      if (!otpDoc) {
        return res.status(400).json({
          sukses: false,
          pesan: 'Kode verifikasi salah atau sudah kedaluwarsa.',
        });
      }

      if (otpDoc.attempts >= 5) {
        return res.status(429).json({
          sukses: false,
          pesan: 'Terlalu banyak percobaan salah. Silakan minta kode atur ulang baru.',
        });
      }

      if (otpDoc.codeHash !== hashOtp(code)) {
        otpDoc.attempts += 1;
        await otpDoc.save();
        return res.status(400).json({
          sukses: false,
          pesan: 'Kode verifikasi salah atau sudah kedaluwarsa.',
        });
      }

      const user = await User.findOne({ email: cleanEmail });
      if (!user) {
        return res.status(404).json({ sukses: false, pesan: 'Akun tidak ditemukan.' });
      }

      otpDoc.usedAt = new Date();
      await otpDoc.save();

      user.passwordHash = await bcrypt.hash(newPassword, 10);
      if (!user.emailVerifiedAt) user.emailVerifiedAt = new Date();
      await user.save();

      return res.json({
        sukses: true,
        pesan: 'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.',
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

  router.put('/profile', requireAuth, async (req, res, next) => {
    try {
      const { name, phone, currentPassword, newPassword } = req.body || {};
      const user = req.user;

      if (name !== undefined && String(name).trim()) {
        user.name = String(name).trim();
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
        if (String(newPassword).length < 8) {
          return res.status(400).json({
            sukses: false,
            pesan: 'Kata sandi baru minimal 8 karakter.',
          });
        }
        if (user.passwordHash) {
          const valid = await bcrypt.compare(String(currentPassword || ''), user.passwordHash);
          if (!valid) {
            return res.status(400).json({
              sukses: false,
              pesan: 'Kata sandi saat ini tidak sesuai.',
            });
          }
        }
        user.passwordHash = await bcrypt.hash(String(newPassword), 10);
      }

      await user.save();
      return res.json({
        sukses: true,
        data: user.toSafeJSON(),
        pesan: 'Profil berhasil diperbarui.',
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
