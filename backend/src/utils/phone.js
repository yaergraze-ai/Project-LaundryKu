export function normalizePhone(raw) {
  if (!raw) return '';
  let cleaned = String(raw).trim().replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('+62')) {
    cleaned = '0' + cleaned.slice(3);
  } else if (cleaned.startsWith('62') && cleaned.length >= 10) {
    cleaned = '0' + cleaned.slice(2);
  }
  return cleaned;
}

export function isValidIndoPhone(phone) {
  return /^08\d{8,12}$/.test(phone);
}
