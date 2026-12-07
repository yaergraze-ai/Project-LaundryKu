import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  ClipboardList,
  Truck,
  Sparkles,
  Ticket,
  Users,
  MessageCircle,
  Star,
  Activity,
  Menu,
  X,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { BrandMark, SPRING_GENTLE } from '../components/MotionPrimitives.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function PanelLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const role = user?.role || 'staf';

  const navItems = [
    ...(role === 'admin' || role === 'staf'
      ? [
          { to: '/panel', label: 'Ringkasan', icon: LayoutDashboard, end: true },
          { to: '/panel/pesanan', label: 'Antrean Pesanan', icon: ClipboardList },
          { to: '/panel/layanan', label: 'Katalog Layanan', icon: Sparkles },
          { to: '/panel/chat', label: 'Chat Pelanggan', icon: MessageCircle },
        ]
      : []),
    ...(role === 'kurir' || role === 'admin'
      ? [{ to: '/panel/kurir', label: 'Tugas Kurir', icon: Truck }]
      : []),
    ...(role === 'admin'
      ? [
          { to: '/panel/voucher', label: 'Voucher Promo', icon: Ticket },
          { to: '/panel/pengguna', label: 'Pengguna & Staf', icon: Users },
          { to: '/panel/ulasan', label: 'Ulasan Pelanggan', icon: Star },
          { to: '/panel/aktivitas', label: 'Log Aktivitas', icon: Activity },
        ]
      : []),
  ];

  const roleBadge = {
    admin: 'Administrator',
    staf: 'Staf Outlet',
    kurir: 'Kurir Antar-Jemput',
  }[role];

  const renderNavContent = (onItemClick) => (
    <>
      <div style={{ padding: '4px 8px 14px' }}>
        <BrandMark subtitle={roleBadge} />
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onItemClick}
              className={({ isActive }) => `panel-nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <Link to="/" className="panel-nav-item" onClick={onItemClick}>
          <ExternalLink size={17} />
          <span>Halaman Publik</span>
        </Link>
        <button
          type="button"
          className="panel-nav-item"
          style={{ border: 'none', background: 'transparent', cursor: 'pointer', width: '100%', textAlign: 'left', color: 'var(--status-danger)' }}
          onClick={() => {
            logout();
            navigate('/masuk');
          }}
        >
          <LogOut size={17} />
          <span>Keluar Akun</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="panel-shell">
      {/* Desktop macOS Sidebar (>= 1024px) */}
      <aside className="panel-sidebar no-print">{renderNavContent(undefined)}</aside>

      {/* Mobile Spring Slide-Over Drawer (< 1024px) — ZERO Bottom Dock */}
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
                background: 'rgba(20, 23, 21, 0.42)',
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
                width: 280,
                maxWidth: '84vw',
                background: 'var(--bg-surface)',
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                boxShadow: 'var(--shadow-float)',
                zIndex: 2,
                overflowY: 'auto',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup menu"
                >
                  <X size={18} />
                </button>
              </div>
              {renderNavContent(() => setDrawerOpen(false))}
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
            <div style={{ fontWeight: 700, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Panel Operasional LaundryKu
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="badge badge-teal">{roleBadge}</span>
            <span style={{ fontSize: 13.5, fontWeight: 600 }} className="desktop-only">
              {user?.name}
            </span>
          </div>
        </header>

        <main className="panel-body">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
