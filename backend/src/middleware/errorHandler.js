export class AppError extends Error {
  constructor(message, statusCode = 400, extra = {}) {
    super(message);
    this.statusCode = statusCode;
    this.extra = extra;
  }
}

export function notFoundHandler(req, res) {
  return res.status(404).json({
    sukses: false,
    pesan: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError || (err?.status && err.status >= 400 && err.status < 500)) {
    return res.status(err.statusCode || err.status).json({
      sukses: false,
      pesan: err.message,
      ...(err.extra || {}),
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      sukses: false,
      pesan: 'Format ID data tidak valid.',
    });
  }

  if (err?.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors || {})[0]?.message || 'Periksa kembali isian formulir Anda.';
    return res.status(400).json({
      sukses: false,
      pesan: firstMsg,
    });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'data';
    const fieldMap = {
      email: 'Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.',
      phone: 'Nomor HP ini sudah terdaftar pada akun lain.',
      code: 'Kode ini sudah dipakai. Gunakan kode lain yang unik.',
      ticketCode: 'Nomor resi bentrok. Silakan coba lagi.',
    };
    return res.status(400).json({
      sukses: false,
      pesan: fieldMap[field] || 'Data tersebut sudah digunakan.',
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[Server Error]', err);
  }

  return res.status(500).json({
    sukses: false,
    pesan: 'Terjadi kendala pada server. Silakan coba beberapa saat lagi.',
  });
}
