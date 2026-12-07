import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '../lib/format.js';

export const SPRING_SNAPPY = { type: 'spring', stiffness: 420, damping: 32 };
export const SPRING_GENTLE = { type: 'spring', stiffness: 300, damping: 28 };

export function PageTransition({ children, className = '' }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function SpringButton({ children, className = 'btn btn-primary', onClick, type = 'button', disabled, style, ...rest }) {
  return (
    <motion.button
      type={type}
      className={className}
      disabled={disabled}
      onClick={onClick}
      style={style}
      whileTap={disabled ? undefined : { scale: 0.965 }}
      transition={SPRING_SNAPPY}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

export function SegmentedControl({ options, value, onChange, layoutId = 'seg-pill' }) {
  return (
    <div className="segmented-control" role="tablist">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={`segmented-item ${active ? 'active' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="segmented-pill-bg"
                transition={SPRING_SNAPPY}
              />
            )}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function BottomSheetModal({ open, onClose, title, subtitle, children, maxWidth = 540 }) {
  return (
    <AnimatePresence>
      {open && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(20, 23, 21, 0.42)',
              backdropFilter: 'blur(6px)',
            }}
          />
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={SPRING_GENTLE}
            className="surface-card"
            style={{
              position: 'relative',
              zIndex: 2,
              width: '100%',
              maxWidth,
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: 24,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>{title}</h3>
                {subtitle && <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-muted)' }}>{subtitle}</p>}
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onClose}
                style={{ padding: 6 }}
                aria-label="Tutup dialog"
              >
                <X size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function OrderStatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] || { label: status, badge: 'badge-neutral' };
  return <span className={`badge ${meta.badge}`}>{meta.label}</span>;
}

export function PaymentStatusBadge({ status }) {
  const meta = PAYMENT_STATUS_META[status] || { label: status, badge: 'badge-neutral' };
  return <span className={`badge ${meta.badge}`}>{meta.label}</span>;
}

export function BrandMark({ size = 34, showWordmark = true, subtitle }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.3),
          background: 'linear-gradient(145deg, #1B7A6B 0%, #156156 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 6px 16px rgba(21, 97, 86, 0.28)',
          flexShrink: 0,
        }}
      >
        <svg width={Math.round(size * 0.56)} height={Math.round(size * 0.56)} viewBox="0 0 24 24" fill="none">
          <path
            d="M12 3.2C8.8 7.5 6 10.6 6 14.2a6 6 0 1 0 12 0c0-3.6-2.8-6.7-6-11Z"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" stroke="#B7EAE0" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      {showWordmark && (
        <div style={{ lineHeight: 1.15 }}>
          <div style={{ fontWeight: 800, fontSize: 16.5, letterSpacing: '-0.025em', color: 'var(--ink-primary)' }}>
            Laundry<span style={{ color: 'var(--brand-primary)' }}>Ku</span>
          </div>
          {subtitle && (
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-muted)' }}>{subtitle}</div>
          )}
        </div>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div
      className="surface-card-sm"
      style={{
        padding: '44px 24px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
      }}
    >
      {Icon && (
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 16,
            background: 'var(--brand-tint)',
            color: 'var(--brand-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 4,
          }}
        >
          <Icon size={24} />
        </div>
      )}
      <div style={{ fontSize: 16, fontWeight: 700 }}>{title}</div>
      {description && (
        <p style={{ margin: 0, maxWidth: 380, fontSize: 14, color: 'var(--ink-muted)' }}>{description}</p>
      )}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}
