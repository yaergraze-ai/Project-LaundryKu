import crypto from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export function validateStrongPassword(password = '') {
  const pw = String(password || '');
  if (pw.length < 8) {
    return { valid: false, message: 'Kata sandi minimal terdiri dari 8 karakter.' };
  }
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw)) {
    return {
      valid: false,
      message: 'Kata sandi wajib mengandung huruf besar, huruf kecil, dan angka.',
    };
  }
  return { valid: true, message: '' };
}

export function getWibNow(baseDate = new Date()) {
  return new Date(baseDate.getTime() + WIB_OFFSET_MS);
}

export function getWibDateString(baseDate = new Date()) {
  const shifted = getWibNow(baseDate);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWibDayRange(offsetDays = 0, baseDate = new Date()) {
  const shifted = getWibNow(baseDate);
  const startUtcMs =
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate() + offsetDays, 0, 0, 0, 0) -
    WIB_OFFSET_MS;
  const start = new Date(startUtcMs);
  const end = new Date(startUtcMs + 86400000);
  const labelDate = new Date(startUtcMs + WIB_OFFSET_MS);
  return {
    start,
    end,
    date: `${labelDate.getUTCFullYear()}-${String(labelDate.getUTCMonth() + 1).padStart(2, '0')}-${String(
      labelDate.getUTCDate()
    ).padStart(2, '0')}`,
    dayOfWeek: labelDate.getUTCDay(),
  };
}

function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32Decode(str) {
  const clean = String(str || '')
    .toUpperCase()
    .replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret() {
  return base32Encode(crypto.randomBytes(20));
}

export function buildTotpUri({ email, secret, issuer = 'LaundryKu' }) {
  const label = encodeURIComponent(`${issuer}:${email}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export function computeTotpCode(secret, stepOffset = 0, nowMs = Date.now()) {
  const key = base32Decode(secret);
  const counter = Math.floor(nowMs / 1000 / 30) + stepOffset;
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  buf.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 1000000).padStart(6, '0');
}

export function verifyTotpCode(secret, inputCode, windowSteps = 1) {
  const clean = String(inputCode || '').replace(/\s+/g, '');
  if (!secret || !/^\d{6}$/.test(clean)) return false;
  for (let delta = -windowSteps; delta <= windowSteps; delta += 1) {
    const expected = computeTotpCode(secret, delta);
    if (crypto.timingSafeEqual(Buffer.from(clean), Buffer.from(expected))) {
      return true;
    }
  }
  return false;
}

export function parseDeviceInfo(req) {
  const ua = String(req.headers['user-agent'] || '');
  const platformHeader = String(req.headers['x-client-platform'] || '').toLowerCase();
  const isAndroid = platformHeader === 'android' || /okhttp|android|laundryku-android/i.test(ua);
  const platform = isAndroid ? 'android' : 'web';
  let deviceName = isAndroid ? 'Aplikasi Android' : 'Browser Web';
  if (/chrome/i.test(ua) && !/edg/i.test(ua)) deviceName = 'Chrome Web';
  else if (/edg/i.test(ua)) deviceName = 'Microsoft Edge';
  else if (/firefox/i.test(ua)) deviceName = 'Firefox Web';
  else if (/safari/i.test(ua) && !/chrome/i.test(ua)) deviceName = 'Safari Web';
  else if (isAndroid) deviceName = 'Android App';
  const ip =
    String(req.headers['x-forwarded-for'] || '')
      .split(',')[0]
      .trim() ||
    req.ip ||
    '127.0.0.1';
  return { platform, deviceName, ipAddress: ip };
}
