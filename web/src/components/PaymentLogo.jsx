import React from 'react';

const BRAND_STYLES = {
  qris: { bg: '#141715', fg: '#FFFFFF', text: 'QRIS', sub: 'Nasional' },
  dana: { bg: '#118EEA', fg: '#FFFFFF', text: 'DANA' },
  gopay: { bg: '#00AED6', fg: '#FFFFFF', text: 'gopay' },
  ovo: { bg: '#4C3494', fg: '#FFFFFF', text: 'OVO' },
  shopeepay: { bg: '#EE4D2D', fg: '#FFFFFF', text: 'ShopeePay' },
  va_bca: { bg: '#0060AF', fg: '#FFFFFF', text: 'BCA' },
  va_mandiri: { bg: '#003D79', fg: '#FFB700', text: 'mandiri' },
  va_bni: { bg: '#F15A23', fg: '#FFFFFF', text: 'BNI' },
  va_bri: { bg: '#00529C', fg: '#FFFFFF', text: 'BRI' },
  va_permata: { bg: '#1E9B4B', fg: '#FFFFFF', text: 'Permata' },
  va_cimb: { bg: '#790008', fg: '#FFFFFF', text: 'CIMB' },
  va_bsi: { bg: '#00A39D', fg: '#FFFFFF', text: 'BSI' },
  alfamart: { bg: '#E1251B', fg: '#FFFFFF', text: 'Alfamart' },
  indomaret: { bg: '#005EB8', fg: '#FFD100', text: 'Indomaret' },
  akulaku: { bg: '#E52E2D', fg: '#FFFFFF', text: 'Akulaku' },
  kredivo: { bg: '#F47B20', fg: '#FFFFFF', text: 'Kredivo' },
  cod: { bg: '#156156', fg: '#FFFFFF', text: 'TUNAI' },
};

export function PaymentLogo({ channel, size = 'md' }) {
  const key = String(channel || 'qris').toLowerCase();
  const cfg = BRAND_STYLES[key] || { bg: '#156156', fg: '#FFFFFF', text: key.toUpperCase() };
  const dims =
    size === 'sm'
      ? { minWidth: 48, height: 26, fontSize: 10, radius: 7, padX: 8 }
      : size === 'lg'
        ? { minWidth: 74, height: 42, fontSize: 13, radius: 11, padX: 12 }
        : { minWidth: 62, height: 34, fontSize: 11, radius: 9, padX: 10 };

  return (
    <div
      style={{
        minWidth: dims.minWidth,
        width: 'auto',
        height: dims.height,
        padding: `0 ${dims.padX}px`,
        borderRadius: dims.radius,
        background: cfg.bg,
        color: cfg.fg,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        fontSize: dims.fontSize,
        letterSpacing: key === 'qris' ? '0.06em' : '-0.02em',
        flexShrink: 0,
        whiteSpace: 'nowrap',
        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.16), 0 2px 6px rgba(0,0,0,0.08)',
        position: 'relative',
      }}
      aria-label={`Logo ${cfg.text}`}
    >
      {key === 'qris' ? (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
          <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
            <rect x="1.5" y="1.5" width="5" height="5" rx="1" stroke="#fff" strokeWidth="1.6" />
            <rect x="9.5" y="1.5" width="5" height="5" rx="1" stroke="#fff" strokeWidth="1.6" />
            <rect x="1.5" y="9.5" width="5" height="5" rx="1" stroke="#fff" strokeWidth="1.6" />
            <rect x="10" y="10" width="2" height="2" fill="#E1251B" />
            <rect x="13" y="12.5" width="2" height="2" fill="#fff" />
          </svg>
          <span>QRIS</span>
        </span>
      ) : key === 'dana' ? (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: 99,
              background: '#fff',
              display: 'inline-block',
            }}
          />
          <span>DANA</span>
        </span>
      ) : key === 'gopay' ? (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 99,
              border: '2px solid #fff',
              display: 'inline-block',
            }}
          />
          <span>gopay</span>
        </span>
      ) : key === 'va_mandiri' ? (
        <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
          <span style={{ fontSize: dims.fontSize - 1, color: '#fff' }}>mandiri</span>
          <span style={{ width: '70%', height: 2.5, background: '#FFB700', borderRadius: 2, marginTop: 2 }} />
        </span>
      ) : key === 'alfamart' ? (
        <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
          <span style={{ fontSize: dims.fontSize - 1.5 }}>Alfamart</span>
          <span style={{ width: '75%', height: 2, background: '#FFD100', marginTop: 2 }} />
        </span>
      ) : (
        <span>{cfg.text}</span>
      )}
    </div>
  );
}

export function QrisEwalletStrip() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      <PaymentLogo channel="dana" size="sm" />
      <PaymentLogo channel="gopay" size="sm" />
      <PaymentLogo channel="ovo" size="sm" />
      <PaymentLogo channel="shopeepay" size="sm" />
      <PaymentLogo channel="va_bca" size="sm" />
    </div>
  );
}
