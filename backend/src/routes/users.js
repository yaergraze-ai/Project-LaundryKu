import express from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { normalizePhone } from '../utils/phone.js';
import { validateStrongPassword } from '../utils/security.js';

export const usersRouter = express.Router();

usersRouter.get('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.role && req.query.role !== 'all') {
      filter.role = String(req.query.role);
    }
    if (req.query.q) {
      const escaped = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
        { phone: { $regex: escaped, $options: 'i' } },
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
    return res.json({
      sukses: true,
      jumlah: users.length,
      data: users.map((u) => u.toSafeJSON()),
      pesan: 'Daftar pengguna berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

function canManageRole(actorRole, targetRole) {
  if (actorRole === 'superadmin') return true;
  if (actorRole === 'admin') return !['admin', 'superadmin'].includes(targetRole);
  return false;
}

usersRouter.post('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { name, email, phone, password, role = 'staf' } = req.body || {};
    const allowedRoles = ['member', 'kurir', 'staf', 'admin', 'superadmin'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ sukses: false, pesan: 'Peran pengguna tidak valid.' });
    }
    if (!canManageRole(req.user.role, role)) {
      return res.status(403).json({
        sukses: false,
        pesan: 'Hanya Superadmin yang dapat membuat akun Admin atau Superadmin.',
      });
    }
    const pwCheck = validateStrongPassword(password);
    if (!name || !email || !pwCheck.valid) {
      return res.status(400).json({
        sukses: false,
        pesan: !pwCheck.valid ? pwCheck.message : 'Nama, email, dan kata sandi wajib diisi.',
      });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const created = await User.create({
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: normalizePhone(phone) || undefined,
      passwordHash,
      role,
      emailVerifiedAt: new Date(),
    });

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'user.create',
      targetType: 'User',
      targetId: String(created._id),
      summary: `Menambahkan akun ${created.name} (${created.role})`,
    });

    return res.status(201).json({
      sukses: true,
      data: created.toSafeJSON(),
      pesan: 'Akun pengguna baru berhasil dibuat.',
    });
  } catch (err) {
    next(err);
  }
});

usersRouter.put('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID pengguna tidak valid.' });
    }
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ sukses: false, pesan: 'Pengguna tidak ditemukan.' });
    }

    if (!canManageRole(req.user.role, user.role)) {
      return res.status(403).json({
        sukses: false,
        pesan: 'Hanya Superadmin yang dapat mengubah akun Admin atau Superadmin.',
      });
    }

    const { name, email, role, phone, isActive, password, points, resetTwoFactor } = req.body || {};
    const isSelf = String(user._id) === String(req.user._id);
    const changes = [];

    if (role !== undefined && role !== user.role) {
      const allowedRoles = ['member', 'kurir', 'staf', 'admin', 'superadmin'];
      if (!allowedRoles.includes(role)) {
        return res.status(400).json({ sukses: false, pesan: 'Peran pengguna tidak valid.' });
      }
      if (!canManageRole(req.user.role, role)) {
        return res.status(403).json({
          sukses: false,
          pesan: 'Hanya Superadmin yang dapat menetapkan peran Admin atau Superadmin.',
        });
      }
      if (isSelf && req.user.role === 'superadmin' && role !== 'superadmin') {
        return res.status(400).json({
          sukses: false,
          pesan: 'Superadmin tidak dapat menurunkan peran akun sendiri.',
        });
      }
      user.role = role;
      changes.push(`peran→${role}`);
    }

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({ sukses: false, pesan: 'Format email tidak valid.' });
      }
      if (normalizedEmail !== user.email) {
        const conflict = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } }).lean();
        if (conflict) {
          return res.status(409).json({ sukses: false, pesan: 'Email tersebut sudah digunakan oleh akun lain.' });
        }
        user.email = normalizedEmail;
        user.emailVerifiedAt = user.emailVerifiedAt || new Date();
        changes.push('email');
      }
    }

    if (name !== undefined && String(name).trim()) {
      user.name = String(name).trim();
    }
    if (phone !== undefined) user.phone = normalizePhone(phone) || undefined;
    if (isActive !== undefined) {
      if (isSelf && !Boolean(isActive)) {
        return res.status(400).json({ sukses: false, pesan: 'Anda tidak dapat menonaktifkan akun sendiri.' });
      }
      user.isActive = Boolean(isActive);
      changes.push(user.isActive ? 'aktif' : 'nonaktif');
    }
    if (points !== undefined && req.user.role === 'superadmin') {
      const parsedPoints = Math.max(0, Math.round(Number(points)));
      if (Number.isFinite(parsedPoints)) {
        user.points = parsedPoints;
        changes.push(`poin→${parsedPoints}`);
      }
    }
    if (resetTwoFactor === true && req.user.role === 'superadmin') {
      user.twoFactorEnabled = false;
      user.twoFactorMethod = 'none';
      user.totpSecret = null;
      user.twoFactorFailedAttempts = 0;
      user.twoFactorLockUntil = null;
      changes.push('reset 2FA');
    }
    if (password) {
      const pwCheck = validateStrongPassword(password);
      if (!pwCheck.valid) {
        return res.status(400).json({ sukses: false, pesan: pwCheck.message });
      }
      user.passwordHash = await bcrypt.hash(String(password), 10);
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      user.twoFactorFailedAttempts = 0;
      user.twoFactorLockUntil = null;
      changes.push('reset sandi');
    }

    await user.save();

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'user.update',
      targetType: 'User',
      targetId: String(user._id),
      summary: `Memperbarui akun ${user.name} (${user.role})${changes.length ? ` [${changes.join(', ')}]` : ''}`,
    });

    return res.json({
      sukses: true,
      data: user.toSafeJSON(),
      pesan: password
        ? `Akun ${user.name} diperbarui dan kata sandi berhasil direset.`
        : 'Data pengguna berhasil diperbarui.',
    });
  } catch (err) {
    next(err);
  }
});

usersRouter.put('/:id/unlock', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID pengguna tidak valid.' });
    }
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ sukses: false, pesan: 'Pengguna tidak ditemukan.' });
    if (!canManageRole(req.user.role, target.role)) {
      return res.status(403).json({
        sukses: false,
        pesan: 'Hanya Superadmin yang dapat membuka kunci akun Admin atau Superadmin.',
      });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { failedLoginAttempts: 0, lockUntil: null, twoFactorFailedAttempts: 0, twoFactorLockUntil: null, isActive: true } },
      { new: true }
    );
    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'user.unlock',
      targetType: 'User',
      targetId: String(user._id),
      summary: `Membuka kunci akun ${user.name} (${user.role})`,
    });
    return res.json({
      sukses: true,
      data: user.toSafeJSON(),
      pesan: `Akun ${user.name} berhasil dibuka kembali.`,
    });
  } catch (err) {
    next(err);
  }
});

usersRouter.delete('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID pengguna tidak valid.' });
    }
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ sukses: false, pesan: 'Anda tidak dapat menghapus akun sendiri.' });
    }
    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ sukses: false, pesan: 'Pengguna tidak ditemukan.' });
    }
    if (!canManageRole(req.user.role, target.role)) {
      return res.status(403).json({
        sukses: false,
        pesan: 'Hanya Superadmin yang dapat menghapus akun Admin atau Superadmin.',
      });
    }
    await target.deleteOne();
    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'user.delete',
      targetType: 'User',
      targetId: String(target._id),
      summary: `Menghapus akun ${target.name} (${target.role})`,
    });

    return res.json({
      sukses: true,
      data: { _id: target._id },
      pesan: 'Pengguna berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
});
