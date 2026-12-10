import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { LoginSession } from '../models/LoginSession.js';
import { normalizePhone, isValidIndoPhone } from '../utils/phone.js';
import {
  validateStrongPassword,
  generateTotpSecret,
  buildTotpUri,
  verifyTotpCode,
} from '../utils/security.js';
import { requireAuth, signToken } from '../middleware/auth.js';

export function registerAccountSecurityRoutes(router, { issueOtp, verifyAndConsumeOtp, recordLoginSession }) {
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
      await issueOtp({ email: req.user.email, phone: req.user.phone, name: req.user.name, purpose: 'set_password' });
      return res.json({
        sukses: true,
        pesan: `Kode verifikasi 6 digit telah dikirim ke ${req.user.email}${req.user.phone ? ' dan WhatsApp' : ''}.`,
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

  // Request email OTP before a Google-only account disables Email 2FA
  router.post('/2fa/disable/request-otp', requireAuth, async (req, res, next) => {
    try {
      await issueOtp({ email: req.user.email, phone: req.user.phone, name: req.user.name, purpose: 'disable_2fa' });
      return res.json({
        sukses: true,
        pesan: `Kode verifikasi 6 digit untuk menonaktifkan 2FA telah dikirim ke ${req.user.email}${req.user.phone ? ' dan WhatsApp' : ''}.`,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/2fa/disable', requireAuth, async (req, res, next) => {
    try {
      const { currentPassword, code } = req.body || {};
      if (req.user.passwordHash) {
        const ok = await bcrypt.compare(String(currentPassword || ''), req.user.passwordHash);
        if (!ok) {
          return res.status(400).json({ sukses: false, pesan: 'Masukkan kata sandi saat ini untuk menonaktifkan 2FA.' });
        }
      } else if (req.user.twoFactor?.enabled) {
        // Google-only accounts without password must verify active TOTP or email OTP
        const cleanCode = String(code || '').trim();
        if (req.user.twoFactor.method === 'totp') {
          if (!verifyTotpCode(req.user.twoFactor.totpSecret, cleanCode)) {
            return res.status(400).json({
              sukses: false,
              pesan: 'Masukkan kode 6 digit Authenticator yang valid untuk menonaktifkan 2FA.',
            });
          }
        } else {
          const check = await verifyAndConsumeOtp({
            email: req.user.email,
            code: cleanCode,
            purpose: 'disable_2fa',
          });
          if (!check.ok) {
            return res.status(check.status).json({
              sukses: false,
              pesan: 'Masukkan kode OTP 6 digit dari email Anda untuk menonaktifkan 2FA.',
            });
          }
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
}
