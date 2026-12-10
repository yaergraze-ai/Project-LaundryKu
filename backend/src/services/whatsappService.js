const sentWhatsAppStore = new Map();

export function getLastSentWhatsApp(phone) {
  const key = toFonnteTarget(phone);
  return sentWhatsAppStore.get(key) || null;
}

export function clearSentWhatsApp() {
  sentWhatsAppStore.clear();
}

export function toFonnteTarget(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length < 9) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function isWhatsAppConfigured() {
  if (String(process.env.WHATSAPP_ENABLED || 'true').toLowerCase() === 'false') {
    return false;
  }
  const token = String(process.env.WHATSAPP_API_TOKEN || process.env.FONNTE_TOKEN || '').trim();
  return Boolean(token) && !token.toLowerCase().includes('placeholder');
}

export async function sendWhatsAppMessage({ phone, message, httpClient = null }) {
  const target = toFonnteTarget(phone);
  if (!target) {
    return { delivered: false, mode: 'invalid_phone', target: '' };
  }

  if (process.env.NODE_ENV === 'test' && !httpClient) {
    sentWhatsAppStore.set(target, { target, message, sentAt: new Date().toISOString() });
    return { delivered: true, mode: 'memory', target };
  }

  if (!httpClient && !isWhatsAppConfigured()) {
    return { delivered: false, mode: 'disabled', target };
  }

  const url = String(process.env.WHATSAPP_API_URL || 'https://api.fonnte.com/send').trim();
  const token = String(process.env.WHATSAPP_API_TOKEN || process.env.FONNTE_TOKEN || 'test-token').trim();
  const body = new URLSearchParams({
    target,
    message: String(message || ''),
    countryCode: '62',
  }).toString();

  try {
    const client = httpClient || fetch;
    const response = await client(url, {
      method: 'POST',
      headers: {
        Authorization: token,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body,
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(5000) : undefined,
    });

    const data = await response.json().catch(() => null);
    if (!response.ok || (data && data.status === false)) {
      const reason = data?.reason || `HTTP ${response.status}`;
      console.warn(`[WhatsAppService] Fonnte delivery failed (${target}): ${reason}`);
      return { delivered: false, mode: 'error', target, reason };
    }

    return { delivered: true, mode: 'fonnte', target, data };
  } catch (err) {
    console.warn(`[WhatsAppService] Network/timeout error (${target}):`, err?.message || err);
    return { delivered: false, mode: 'error', target, reason: err?.message || 'network_error' };
  }
}

export async function sendOtpWhatsApp({ phone, name = 'Pelanggan', code, purpose = 'register', httpClient = null }) {
  const actionMap = {
    register: 'menyelesaikan pendaftaran akun LaundryKu Anda',
    login_otp: 'masuk ke akun LaundryKu Anda tanpa kata sandi',
    login_2fa: 'verifikasi masuk 2 langkah akun LaundryKu Anda',
    reset_password: 'mengatur ulang kata sandi akun LaundryKu Anda',
    set_password: 'mengonfirmasi pembuatan kata sandi baru akun LaundryKu Anda',
    disable_2fa: 'menonaktifkan Verifikasi 2 Langkah akun LaundryKu Anda',
  };
  const action = actionMap[purpose] || actionMap.register;
  const cleanName = String(name || 'Pelanggan').trim() || 'Pelanggan';
  const message = [
    `*LaundryKu Cirebon*`,
    `Halo ${cleanName},`,
    '',
    `Kode OTP Anda untuk ${action}:`,
    `*${code}*`,
    '',
    `Berlaku selama 10 menit. Demi keamanan akun, jangan bagikan kode ini kepada siapa pun.`,
  ].join('\n');

  return sendWhatsAppMessage({ phone, message, httpClient });
}

export async function sendOrderUpdateWhatsApp({
  phone,
  customerName = 'Pelanggan',
  ticketCode = '-',
  title = 'Pembaruan Pesanan',
  message = '',
  httpClient = null,
}) {
  const cleanName = String(customerName || 'Pelanggan').trim() || 'Pelanggan';
  const text = [
    `*LaundryKu* — ${title}`,
    `Halo ${cleanName},`,
    `Resi: *${ticketCode}*`,
    message,
  ]
    .filter(Boolean)
    .join('\n');

  return sendWhatsAppMessage({ phone, message: text, httpClient });
}
