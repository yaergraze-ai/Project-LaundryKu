import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET belum dikonfigurasi.');
  }
  return secret;
}

export function signToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      tv: user.tokenVersion || 0,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

export function signChallengeToken(user, method) {
  return jwt.sign(
    {
      sub: String(user._id),
      type: '2fa_challenge',
      method,
      tv: user.tokenVersion || 0,
    },
    getJwtSecret(),
    { expiresIn: '10m' }
  );
}

export function verifyChallengeToken(token) {
  const payload = jwt.verify(token, getJwtSecret());
  if (payload.type !== '2fa_challenge') {
    throw new Error('Token verifikasi tidak valid.');
  }
  return payload;
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        sukses: false,
        pesan: 'Sesi autentikasi diperlukan. Silakan masuk terlebih dahulu.',
      });
    }

    const token = authHeader.slice(7).trim();
    const payload = jwt.verify(token, getJwtSecret());
    if (payload.type === '2fa_challenge') {
      return res.status(401).json({
        sukses: false,
        pesan: 'Selesaikan verifikasi 2 langkah terlebih dahulu.',
      });
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({
        sukses: false,
        pesan: 'Akun tidak ditemukan. Silakan masuk kembali.',
      });
    }

    if ((payload.tv ?? 0) !== (user.tokenVersion || 0)) {
      return res.status(401).json({
        sukses: false,
        pesan: 'Sesi Anda telah berakhir karena keluar dari semua perangkat atau ganti sandi. Silakan masuk kembali.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        sukses: false,
        pesan: 'Akun Anda sedang dinonaktifkan.',
      });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({
      sukses: false,
      pesan: 'Token sesi tidak valid atau telah kedaluwarsa. Silakan masuk kembali.',
    });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const payload = jwt.verify(token, getJwtSecret());
      if (payload.type !== '2fa_challenge') {
        const user = await User.findById(payload.sub);
        if (user && user.isActive && (payload.tv ?? 0) === (user.tokenVersion || 0)) {
          req.user = user;
        }
      }
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        sukses: false,
        pesan: 'Sesi autentikasi diperlukan.',
      });
    }
    const allowed = roles.includes('admin') ? [...roles, 'superadmin'] : roles;
    if (!allowed.includes(req.user.role)) {
      return res.status(403).json({
        sukses: false,
        pesan: 'Akses ditolak. Peran Anda tidak memiliki izin untuk tindakan ini.',
      });
    }
    next();
  };
}
