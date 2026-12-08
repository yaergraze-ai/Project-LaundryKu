import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutGrid,
  ClipboardList,
  Truck,
  Sparkles,
  Ticket,
  Users,
  MessageCircle,
  Star,
  Shield,
  Boxes,
  Wallet,
  ShieldAlert,
  Store,
  User,
  Menu,
  X,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { AnimatedOutlet, BrandMark, SPRING_BOUNCY, SPRING_GENTLE } from '../components/MotionPrimitives.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function PanelLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const role = user?.role || 'staf';
  const isAdmin = role === 'admin' || role === 'superadmin';

  const groups = [
    {
      label: 'OPERASIONAL',
      items: [
        ...(isAdmin || role === 'staf'
          ? [
              { to: '/panel', label: 'Dashboard', icon: LayoutGrid, end: true },
              { to: '/panel/pesanan', label: 'Antrean Cucian', icon: ClipboardList },
            ]
          : []),
        ...(role === 'kurir' || role === 'staf' || isAdmin
          ? [{ to: '/panel/kurir', label: role === 'staf' ? 'Kurir & COD' : 'Tugas Kurir', icon: Truck }]
          : []),
        ...(isAdmin || role === 'staf'
          ? [
              { to: '/panel/chat', label: 'Chat Pelanggan', icon: MessageCircle },
              { to: '/panel/komplain', label: 'Komplain & Garansi', icon: ShieldAlert },
            ]
          : []),
      ],
    },
    ...(isAdmin || role === 'staf'
      ? [
          {
            label: 'KATALOG, STOK & KEUANGAN',
            items: [
              { to: '/panel/layanan', label: 'Layanan & Harga', icon: Sparkles },
              { to: '/panel/stok', label: 'Stok Bahan Baku', icon: Boxes },
              { to: '/panel/keuangan', label: 'Keuangan & Laba', icon: Wallet },
              ...(isAdmin ? [{ to: '/panel/voucher', label: 'Voucher Promo', icon: Ticket }] : []),
            ],
          },
        ]
      : []),
    ...(isAdmin || role === 'staf'
      ? [
          {
            label: 'MANAJEMEN',
            items: [
              ...(isAdmin
                ? [
                    { to: '/panel/cabang', label: 'Cabang Outlet', icon: Store },
                    { to: '/panel/pengguna', label: 'Akun & Peran', icon: Users },
                  ]
                : []),
              { to: '/panel/ulasan', label: 'Ulasan & Balasan', icon: Star },
              { to: '/panel/aktivitas', label: 'Riwayat Aktivitas', icon: Shield },
            ],
          },
        ]
      : []),
    {
      label: 'AKUN',
      items: [{ to: '/panel/profil', label: 'Profil & Keamanan', icon: User }],
    },
  ].filter((g) => g.items.length > 0);

  const roleLabel = {
    superadmin: 'Superadmin',
    admin: 'Admin Outlet',
    staf: 'Staf Outlet',
    kurir: 'Kurir Antar-Jemput',
  }[role];

  const initials = (user?.name || 'AD')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const renderSidebarContent = (onItemClick) => (
    <>
      <div
        style={{
          padding: onItemClick ? '2px 2px 8px 8px' : '2px 8px 8px',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <BrandMark size={34} subtitle="Panel Operasional" />
        {onItemClick && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onItemClick}
            aria-label="Tutup menu"
            style={{ padding: 6, flexShrink: 0 }}
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="panel-nav-scroll">
        {groups.map((grp) => (
          <div key={grp.label}>
            <div className="panel-section-label">{grp.label}</div>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {grp.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onItemClick}
                    className={({ isActive }) => `panel-nav-item nav-has-pill ${isActive ? 'active' : ''}`}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId={onItemClick ? 'panel-drawer-pill' : 'panel-sidebar-pill'}
                            className="panel-nav-pill"
                            transition={SPRING_BOUNCY}
                          />
                        )}
                        <Icon size={17} />
                        <span>{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      {/* Bottom User Card (Always pinned & visible) */}
      <div style={{ flexShrink: 0, marginTop: 8, paddingTop: 10, borderTop: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <Link to="/" className="panel-nav-item" style={{ padding: '8px 12px' }} onClick={onItemClick}>
          <ExternalLink size={16} />
          <span>Halaman Publik</span>
        </Link>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: 16,
            background: 'var(--bg-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <Link
            to="/panel/profil"
            onClick={onItemClick}
            style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}
            title="Buka Profil & Keamanan"
          >
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user?.name || roleLabel}
                style={{ width: 34, height: 34, borderRadius: 999, objectFit: 'cover', flexShrink: 0 }}
              />
            ) : (
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 999,
                  background: 'var(--brand-tint)',
                  color: 'var(--brand-primary)',
                  fontWeight: 800,
                  fontSize: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {initials}
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name || roleLabel}
              </div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {roleLabel}
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              logout();
              navigate('/masuk');
            }}
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--status-danger)',
              cursor: 'pointer',
              padding: 6,
              display: 'flex',
              flexShrink: 0,
            }}
            title="Keluar Sesi"
            aria-label="Keluar Sesi"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="panel-shell">
      {/* Desktop macOS Sidebar (>= 1024px) */}
      <aside className="panel-sidebar no-print">{renderSidebarContent(undefined)}</aside>

      {/* Mobile & Narrow Window Spring Slide-Over Drawer (< 1024px) — ZERO Bottom Dock */}
      <AnimatePresence>
        {drawerOpen && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 70 }}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(17, 24, 28, 0.42)',
                backdropFilter: 'blur(4px)',
              }}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={SPRING_GENTLE}
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                bottom: 0,
                width: 276,
                maxWidth: '84vw',
                background: 'var(--bg-surface)',
                padding: '16px 14px',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: 'var(--shadow-float)',
                zIndex: 2,
                overflow: 'hidden',
              }}
            >
              {renderSidebarContent(() => setDrawerOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="panel-content">
        <header className="panel-topbar no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm mobile-menu-btn"
              style={{ padding: '8px 10px', flexShrink: 0 }}
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
            >
              <Menu size={18} />
            </button>
            <div style={{ fontWeight: 800, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              LaundryKu · {roleLabel}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <Link to="/panel/profil" className="badge badge-teal" title="Profil & Keamanan Akun">
              {user?.name?.split(' ')[0] || roleLabel}
            </Link>
          </div>
        </header>

        <main className="panel-body">
          <AnimatedOutlet />
        </main>
      </div>
    </div>
  );
}
