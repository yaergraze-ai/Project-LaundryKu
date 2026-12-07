import React from 'react';

const LABELS = {
  qris: 'QRIS Nasional',
  dana: 'DANA',
  gopay: 'GoPay',
  ovo: 'OVO',
  shopeepay: 'ShopeePay',
  va_bca: 'Bank BCA',
  va_mandiri: 'Bank Mandiri',
  va_bni: 'Bank BNI',
  va_bri: 'Bank BRI',
  va_permata: 'Permata Bank',
  va_cimb: 'CIMB Niaga',
  va_bsi: 'Bank Syariah Indonesia',
  alfamart: 'Alfamart',
  indomaret: 'Indomaret',
  akulaku: 'Akulaku',
  kredivo: 'Kredivo',
  cod: 'Tunai / COD',
};

/* 100% Authentic Official PNG Payment Brand Logos (Zero CSS text boxes / zero drawn SVG) */
export function PaymentLogo({ channel, size = 'md', onDark = false }) {
  const key = String(channel || 'qris').toLowerCase();
  const safeKey = LABELS[key] ? key : 'cod';
  const dims =
    size === 'sm'
      ? { width: 64, height: 30, pad: '4px 8px', radius: 9 }
      : size === 'lg'
        ? { width: 104, height: 46, pad: '6px 12px', radius: 13 }
        : { width: 82, height: 36, pad: '5px 10px', radius: 11 };

  return (
    <div
      style={{
        width: dims.width,
        height: dims.height,
        padding: dims.pad,
        borderRadius: dims.radius,
        background: '#FFFFFF',
        border: onDark ? '1px solid rgba(255,255,255,0.45)' : '1px solid rgba(17, 24, 28, 0.09)',
        boxShadow: onDark ? '0 4px 14px rgba(0,0,0,0.18)' : '0 2px 6px rgba(17, 24, 28, 0.05)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        overflow: 'hidden',
      }}
      title={LABELS[safeKey]}
    >
      <img
        src={`/images/payments/${safeKey}.png`}
        alt={`Logo ${LABELS[safeKey]}`}
        loading="lazy"
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          width: 'auto',
          height: 'auto',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    </div>
  );
}

export function QrisEwalletStrip({ feeLabel, onDark = false }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      <PaymentLogo channel="qris" size="sm" onDark={onDark} />
      <PaymentLogo channel="dana" size="sm" onDark={onDark} />
      <PaymentLogo channel="gopay" size="sm" onDark={onDark} />
      <PaymentLogo channel="ovo" size="sm" onDark={onDark} />
      <PaymentLogo channel="shopeepay" size="sm" onDark={onDark} />
      {feeLabel && (
        <span
          className="tabular"
          style={{
            marginLeft: 'auto',
            fontSize: 12,
            fontWeight: 800,
            color: onDark ? '#8CF0DA' : 'var(--brand-primary)',
          }}
        >
          {feeLabel}
        </span>
      )}
    </div>
  );
}
