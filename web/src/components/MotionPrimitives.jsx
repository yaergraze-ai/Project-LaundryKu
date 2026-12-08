import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '../lib/format.js';

export const SPRING_SNAPPY = { type: 'spring', stiffness: 440, damping: 30 };
export const SPRING_GENTLE = { type: 'spring', stiffness: 290, damping: 26 };
export const SPRING_BOUNCY = { type: 'spring', stiffness: 360, damping: 22 };

export function PageTransition({ children, className = '' }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCard({ children, className = 'surface-card card-glow', delay = 0, style, onClick }) {
  return (
    <motion.div
      className={className}
      style={style}
      onClick={onClick}
      initial={{ opacity: 0, y: 12, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: -4, transition: SPRING_SNAPPY }}
      whileTap={onClick ? { scale: 0.985 } : undefined}
      transition={{ duration: 0.3, delay: Math.min(delay, 0.25), ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* Flagship iOS App Store Smooth Touch/Mouse Swipeable Carousel */
export function SwipeCarousel({ children, title, subtitle, action, itemMinWidth = 280 }) {
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateEdges = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    updateEdges();
    const timer = setTimeout(updateEdges, 120);
    window.addEventListener('resize', updateEdges);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateEdges);
    };
  }, [children]);

  const scrollByCard = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * (itemMinWidth + 18), behavior: 'smooth' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {(title || action) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
          <div>
            {subtitle && (
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--brand-primary)', marginBottom: 4 }}>
                {subtitle}
              </div>
            )}
            {title && <h2 style={{ margin: 0, fontSize: 'clamp(20px, 2.8vw, 28px)', fontWeight: 800 }}>{title}</h2>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'inline-flex', gap: 6 }}>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => scrollByCard(-1)}
                disabled={!canPrev}
                className="btn btn-secondary btn-sm"
                style={{ padding: 8, opacity: canPrev ? 1 : 0.4 }}
                aria-label="Geser kiri"
              >
                <ChevronLeft size={16} />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => scrollByCard(1)}
                disabled={!canNext}
                className="btn btn-secondary btn-sm"
                style={{ padding: 8, opacity: canNext ? 1 : 0.4 }}
                aria-label="Geser kanan"
              >
                <ChevronRight size={16} />
              </motion.button>
            </div>
            {action}
          </div>
        </div>
      )}

      <div
        ref={trackRef}
        onScroll={updateEdges}
        className="swipe-track"
        style={{ '--swipe-card-w': `${itemMinWidth}px` }}
      >
        {children}
      </div>
    </div>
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
      whileHover={disabled ? undefined : { y: -1.5 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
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

export function BottomSheetModal({ open, onClose, title, subtitle, children, maxWidth = 560 }) {
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="modal-portal-wrap"
          role="dialog"
          aria-modal="true"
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
            className="no-print"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(17, 24, 28, 0.46)',
              backdropFilter: 'blur(8px)',
            }}
          />
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={SPRING_BOUNCY}
            className="surface-card modal-sheet-card"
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
            <div className="no-print" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>{title}</h3>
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

export function BrandMark({ size = 36, showWordmark = true, subtitle, light = false }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
      <motion.div
        whileHover={{ rotate: 12, scale: 1.05 }}
        transition={SPRING_SNAPPY}
        style={{
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.31),
          background: light ? 'rgba(255,255,255,0.22)' : 'linear-gradient(145deg, #1E8A78 0%, #156156 62%, #0F473E 100%)',
          border: light ? '1px solid rgba(255,255,255,0.35)' : 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: light ? 'none' : '0 8px 18px -3px rgba(21, 97, 86, 0.38)',
          flexShrink: 0,
        }}
      >
        <svg width={Math.round(size * 0.54)} height={Math.round(size * 0.54)} viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2.8L14.3 9.7L21.2 12L14.3 14.3L12 21.2L9.7 14.3L2.8 12L9.7 9.7L12 2.8Z"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        </svg>
      </motion.div>
      {showWordmark && (
        <div style={{ lineHeight: 1.15, minWidth: 0 }}>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: 16.5,
              letterSpacing: '-0.03em',
              color: light ? '#FFFFFF' : 'var(--ink-primary)',
              whiteSpace: 'nowrap',
            }}
          >
            LaundryKu
          </div>
          {subtitle && (
            <div style={{ fontSize: 11, fontWeight: 600, color: light ? 'rgba(255,255,255,0.78)' : 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
              {subtitle}
            </div>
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
