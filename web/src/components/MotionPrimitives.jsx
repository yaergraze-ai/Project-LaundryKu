import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useOutlet } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '../lib/format.js';

export const SPRING_SNAPPY = { type: 'spring', stiffness: 460, damping: 28, mass: 0.85 };
export const SPRING_GENTLE = { type: 'spring', stiffness: 280, damping: 24, mass: 0.95 };
export const SPRING_BOUNCY = { type: 'spring', stiffness: 390, damping: 22, mass: 0.8 };
export const EASE_SILKY = [0.22, 1, 0.36, 1];

/* Smooth Top Reading Progress Indicator (Apple / Linear Style) */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });
  return <motion.div className="scroll-progress-bar no-print" style={{ scaleX }} aria-hidden="true" />;
}

/* Shimmer Loading Skeletons */
export function SkeletonBlock({ height = 18, width = '100%', radius = 12, style }) {
  return <div className="skeleton-shimmer" style={{ height, width, borderRadius: radius, ...style }} aria-hidden="true" />;
}

export function DashboardSkeleton({ cards = 4 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="grid-4">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <SkeletonBlock height={11} width="46%" radius={99} />
            <SkeletonBlock height={28} width="68%" radius={10} />
            <SkeletonBlock height={11} width="54%" radius={99} />
          </div>
        ))}
      </div>
      <div className="grid-2">
        <div className="surface-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <SkeletonBlock height={18} width="40%" />
          <SkeletonBlock height={156} width="100%" radius={16} />
        </div>
        <div className="surface-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <SkeletonBlock height={18} width="46%" />
          <SkeletonBlock height={44} width="100%" radius={14} />
          <SkeletonBlock height={44} width="100%" radius={14} />
          <SkeletonBlock height={44} width="100%" radius={14} />
        </div>
      </div>
    </div>
  );
}

/* Single-layer page wrapper: passthrough inside AnimatedOutlet, smooth fade-slide when standalone */
export function PageTransition({ children, className = '', standalone = false }) {
  if (!standalone) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_SILKY }}
    >
      {children}
    </motion.div>
  );
}

/* Single-layer Route-aware Outlet: instant switch with gentle enter glide (zero blank mode="wait" flash) */
export function AnimatedOutlet() {
  const location = useLocation();
  const outlet = useOutlet();
  return (
    <motion.div
      key={location.pathname}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: EASE_SILKY }}
    >
      {outlet}
    </motion.div>
  );
}

/* Refined Scroll-Reveal Card: calm upward entrance, clean hover lift ONLY on interactive cards, zero 3D wobble or cursor blotch */
export function AnimatedCard({
  children,
  className = 'surface-card card-glow',
  delay = 0,
  style,
  onClick,
  hoverable = false,
}) {
  const interactive = Boolean(onClick || hoverable);
  return (
    <motion.div
      className={className}
      style={style}
      onClick={onClick}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      whileHover={interactive ? { y: -3, transition: SPRING_SNAPPY } : undefined}
      whileTap={onClick ? { scale: 0.985, y: 0 } : undefined}
      transition={{
        duration: 0.36,
        ease: EASE_SILKY,
        delay: Math.min(delay, 0.22),
      }}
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
            {(canPrev || canNext) && (
              <div style={{ display: 'inline-flex', gap: 6 }}>
                <motion.button
                  type="button"
                  whileHover={canPrev ? { scale: 1.06 } : undefined}
                  whileTap={{ scale: 0.9 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => scrollByCard(-1)}
                  disabled={!canPrev}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: 8, opacity: canPrev ? 1 : 0.35 }}
                  aria-label="Geser kiri"
                >
                  <ChevronLeft size={16} />
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={canNext ? { scale: 1.06 } : undefined}
                  whileTap={{ scale: 0.9 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => scrollByCard(1)}
                  disabled={!canNext}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: 8, opacity: canNext ? 1 : 0.35 }}
                  aria-label="Geser kanan"
                >
                  <ChevronRight size={16} />
                </motion.button>
              </div>
            )}
            {action}
          </div>
        </div>
      )}

      <div className={`swipe-wrap ${canPrev ? 'has-prev' : ''} ${canNext ? 'has-next' : ''}`}>
        <div
          ref={trackRef}
          onScroll={updateEdges}
          className="swipe-track"
          style={{ '--swipe-card-w': `${itemMinWidth}px` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/* Shimmering Spring Button with juicy hover lift & tactile squash */
export function SpringButton({ children, className = 'btn btn-primary', onClick, type = 'button', disabled, style, ...rest }) {
  return (
    <motion.button
      type={type}
      className={`${className} btn-sheen`}
      disabled={disabled}
      onClick={onClick}
      style={style}
      whileHover={disabled ? undefined : { y: -2.5, scale: 1.02 }}
      whileTap={disabled ? undefined : { scale: 0.94, y: 0 }}
      transition={SPRING_BOUNCY}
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
                transition={SPRING_BOUNCY}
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
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const modalContent = (
    <AnimatePresence>
      {open && (
        <div
          className="modal-portal-wrap"
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999,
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
            transition={{ duration: 0.22 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 22, 0.56)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={SPRING_SNAPPY}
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
              <motion.button
                type="button"
                whileHover={{ rotate: 90, scale: 1.08 }}
                whileTap={{ scale: 0.9 }}
                transition={SPRING_SNAPPY}
                className="btn btn-ghost btn-sm"
                onClick={onClose}
                style={{ padding: 6 }}
                aria-label="Tutup dialog"
              >
                <X size={18} />
              </motion.button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modalContent;
  return createPortal(modalContent, document.body);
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
        whileHover={{ rotate: 18, scale: 1.09 }}
        whileTap={{ scale: 0.92 }}
        transition={SPRING_BOUNCY}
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

export function EmptyState({ icon: Icon, title, description, action, borderless = false }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={SPRING_GENTLE}
      className={borderless ? '' : 'surface-card-sm'}
      style={{
        padding: borderless ? '28px 16px' : '44px 24px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
      }}
    >
      {Icon && (
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            width: 56,
            height: 56,
            borderRadius: 18,
            background: 'var(--brand-tint)',
            color: 'var(--brand-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 4,
            boxShadow: '0 10px 22px -6px rgba(21, 97, 86, 0.22)',
          }}
        >
          <Icon size={25} />
        </motion.div>
      )}
      <div style={{ fontSize: 16, fontWeight: 700 }}>{title}</div>
      {description && (
        <p style={{ margin: 0, maxWidth: 380, fontSize: 14, color: 'var(--ink-muted)' }}>{description}</p>
      )}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </motion.div>
  );
}
