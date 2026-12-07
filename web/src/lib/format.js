export function formatRupiah(amount) {
  const num = Number(amount || 0);
  return 'Rp ' + Math.round(num).toLocaleString('id-ID');
}

export function formatDateTime(iso) {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return String(iso);
  }
}

export function formatShortDate(iso) {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return String(iso);
  }
}

export const ORDER_STATUS_META = {
  menunggu_jemput: { label: 'Menunggu Jemput', badge: 'badge-warn', step: 1 },
  dijemput_kurir: { label: 'Dijemput Kurir', badge: 'badge-info', step: 2 },
  antrean_cuci: { label: 'Antrean Cuci', badge: 'badge-neutral', step: 3 },
  sedang_dicuci: { label: 'Sedang Dicuci', badge: 'badge-teal', step: 4 },
  setrika_packing: { label: 'Setrika & Packing', badge: 'badge-info', step: 5 },
  siap_antar: { label: 'Siap Antar / Ambil', badge: 'badge-terracotta', step: 6 },
  diantar_kurir: { label: 'Diantar Kurir', badge: 'badge-info', step: 7 },
  selesai: { label: 'Selesai', badge: 'badge-success', step: 8 },
  dibatalkan: { label: 'Dibatalkan', badge: 'badge-danger', step: 0 },
};

export const PAYMENT_STATUS_META = {
  belum_bayar: { label: 'Belum Bayar', badge: 'badge-warn' },
  menunggu_pembayaran: { label: 'Menunggu Pembayaran', badge: 'badge-info' },
  lunas: { label: 'Lunas', badge: 'badge-success' },
  kadaluarsa: { label: 'Kedaluwarsa', badge: 'badge-danger' },
  gagal: { label: 'Gagal', badge: 'badge-danger' },
};

export const CATEGORY_LABELS = {
  all: 'Semua',
  kiloan: 'Kiloan',
  express: 'Express',
  satuan: 'Satuan',
  bedcover: 'Bedcover & Rumah',
  sepatu_tas: 'Sepatu & Tas',
};

// Computes preview fee directly from /api/payments/channels server schedule
export function computeFeeFromChannel(channelObj, baseAmount) {
  const base = Math.max(0, Number(baseAmount || 0));
  if (!channelObj || channelObj.id === 'cod' || channelObj.id === 'cash') return 0;
  if (channelObj.feeType === 'percent_min') {
    const rate = Number(channelObj.feeRate || 0);
    const min = Number(channelObj.feeMin || 0);
    return Math.max(min, Math.round(base * rate));
  }
  return Math.max(0, Number(channelObj.feeFlat || 0));
}

export function checkPasswordStrength(password = '') {
  const pw = String(password || '');
  const rules = {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /\d/.test(pw),
  };
  const score = Object.values(rules).filter(Boolean).length;
  return { rules, score, valid: score === 4 };
}

export function roleHomePath(role) {
  if (role === 'superadmin' || role === 'admin' || role === 'staf') return '/panel';
  if (role === 'kurir') return '/panel/kurir';
  return '/member';
}
