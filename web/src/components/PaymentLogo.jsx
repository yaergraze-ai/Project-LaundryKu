import React from 'react';

const BRAND_STYLES = {
  qris: { bg: '#D71920', fg: '#FFFFFF', text: 'QRIS' },
  dana: { bg: '#118EEA', fg: '#FFFFFF', text: 'DANA' },
  gopay: { bg: '#00AED6', fg: '#FFFFFF', text: 'gopay' },
  ovo: { bg: '#4C3494', fg: '#FFFFFF', text: 'OVO' },
  shopeepay: { bg: '#EE4D2D', fg: '#FFFFFF', text: 'SPay' },
  va_bca: { bg: '#0060AF', fg: '#FFFFFF', text: 'BCA' },
  va_mandiri: { bg: '#003D79', fg: '#FFFFFF', text: 'mandiri' },
  va_bni: { bg: '#006677', fg: '#FFFFFF', text: 'BNI' },
  va_bri: { bg: '#00529C', fg: '#FFFFFF', text: 'BRI' },
  va_permata: { bg: '#1E9B4B', fg: '#FFFFFF', text: 'Permata' },
  va_cimb: { bg: '#790008', fg: '#FFFFFF', text: 'CIMB' },
  va_bsi: { bg: '#00A39D', fg: '#FFFFFF', text: 'BSI' },
  alfamart: { bg: '#E1251B', fg: '#FFFFFF', text: 'Alfamart' },
  indomaret: { bg: '#005EB8', fg: '#FFFFFF', text: 'Indomaret' },
  akulaku: { bg: '#E52E2D', fg: '#FFFFFF', text: 'Akulaku' },
  kredivo: { bg: '#0EA5E9', fg: '#FFFFFF', text: 'Kredivo' },
  cod: { bg: '#156156', fg: '#FFFFFF', text: 'COD' },
};

/* Crisp Pill Fintech Badges matching FigCraft Pages 03, 06 & 08 */
export function PaymentLogo({ channel, size = 'md' }) {
  const key = String(channel || 'qris').toLowerCase();
  const cfg = BRAND_STYLES[key] || { bg: '#156156', fg: '#FFFFFF', text: key.toUpperCase() };
  const dims =
    size === 'sm'
      ? { minWidth: 48, height: 24, fontSize: 10, padX: 9 }
      : size === 'lg'
        ? { minWidth: 68, height: 34, fontSize: 12.5, padX: 13 }
        : { minWidth: 58, height: 28, fontSize: 11, padX: 11 };

  return (
    <div
      style={{
        minWidth: dims.minWidth,
        width: 'auto',
        height: dims.height,
        padding: `0 ${dims.padX}px`,
        borderRadius: 999,
        background: cfg.bg,
        color: cfg.fg,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-display)',
        fontWeight: 800,
        fontSize: dims.fontSize,
        letterSpacing: key === 'qris' || key === 'cod' ? '0.04em' : '-0.02em',
        flexShrink: 0,
        whiteSpace: 'nowrap',
        boxShadow: '0 2px 6px rgba(17, 24, 28, 0.1)',
      }}
      aria-label={`Logo ${cfg.text}`}
    >
      {cfg.text}
    </div>
  );
}

export function QrisEwalletStrip({ feeLabel }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      <PaymentLogo channel="qris" size="sm" />
      <PaymentLogo channel="dana" size="sm" />
      <PaymentLogo channel="gopay" size="sm" />
      <PaymentLogo channel="ovo" size="sm" />
      <PaymentLogo channel="shopeepay" size="sm" />
      {feeLabel && (
        <span className="tabular" style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 700, color: 'var(--brand-primary)' }}>
          {feeLabel}
        </span>
      )}
    </div>
  );
}
