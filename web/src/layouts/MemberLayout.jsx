import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  ShoppingBag,
  Plus,
  MessageCircle,
  User,
  Bell,
  LogOut,
  CheckCheck,
} from 'lucide-react';
import { AnimatedOutlet, BrandMark, ScrollProgressBar, SPRING_BOUNCY, SPRING_SNAPPY } from '../components/MotionPrimitives.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { formatDateTime } from '../lib/format.js';

export function MemberLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifs, setNotifs] = useState([]);
  const [unread, setUnread] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);

  const loadNotifications = async () => {
    try {
      const res = await api.get('/api/notifications');
      setNotifs(res.data || []);
      setUnread(res.unreadCount || 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(() => {
      if (!document.hidden) loadNotifications();
    }, 20000);
    const onVisibility = () => {
      if (!document.hidden) loadNotifications();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const markAllRead = async () => {
    try {
      await api.put('/api/notifications/read-all', {});
      setUnread(0);
      setNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // silent
    }
  };

  const initials = (user?.name || 'M')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const desktopLinks = [
    { to: '/member', label: 'Beranda', end: true },
    { to: '/member/pesan', label: 'Pesan' },
    { to: '/member/pesanan', label: 'Pesanan' },
    { to: '/member/poin', label: 'Voucher & Poin' },
    { to: '/member/alamat', label: 'Alamat' },
    { to: '/member/komplain', label: 'Garansi' },
    { to: '/member/chat', label: 'Chat' },
    { to: '/member/profil', label: 'Profil' },
  ];

  const isPaymentRoute = location.pathname.startsWith('/member/bayar');

  return (
    <div className="member-shell">
      <ScrollProgressBar />
      {/* FigCraft Page 08 Floating White Capsule Topbar */}
      <header className="member-topbar-outer no-print">
        <div className="member-topbar-pill">
          <Link to="/member">
            <BrandMark size={34} />
          </Link>

          <nav className="nav-links member-desktop-nav" aria-label="Navigasi Member">
            {desktopLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => {
                  const active = isActive || (item.to === '/member/pesanan' && isPaymentRoute);
                  return `nav-link nav-has-pill ${active ? 'active' : ''}`;
                }}
              >
                {({ isActive }) => {
                  const active = isActive || (item.to === '/member/pesanan' && isPaymentRoute);
                  return (
                    <>
                      {active && (
                        <motion.span
                          layoutId="member-nav-pill"
                          className="nav-liquid-pill"
                          transition={SPRING_BOUNCY}
                        />
                      )}
                      <span>{item.label}</span>
                    </>
                  );
                }}
              </NavLink>
            ))}
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ position: 'relative', padding: 8, background: 'var(--bg-subtle)' }}
              onClick={() => setBellOpen((v) => !v)}
              aria-label="Notifikasi"
            >
              <Bell size={17} color="var(--ink-primary)" />
              {unread > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: 3,
                    right: 3,
                    width: 8,
                    height: 8,
                    borderRadius: 99,
                    background: 'var(--accent-terracotta)',
                    boxShadow: '0 0 0 2px #fff',
                  }}
                />
              )}
            </button>

            <Link to="/member/profil" className="member-avatar-pill">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    objectFit: 'cover',
                    flexShrink: 0,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    background: 'var(--brand-primary)',
                    color: '#fff',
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
              <div className="member-desktop-nav member-avatar-meta" style={{ lineHeight: 1.2, paddingRight: 4 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-primary)' }}>{user?.name}</div>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)', fontWeight: 600 }}>
                  {user?.tier || 'Bronze'} · {user?.points || 0} Poin
                </div>
              </div>
            </Link>

            <button
              type="button"
              className="btn btn-ghost btn-sm member-desktop-nav"
              style={{ padding: 8 }}
              onClick={() => {
                logout();
                navigate('/masuk');
              }}
              title="Keluar"
              aria-label="Keluar"
            >
              <LogOut size={16} color="var(--ink-muted)" />
            </button>

            <AnimatePresence>
              {bellOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  className="surface-card"
                  style={{
                    position: 'absolute',
                    top: 48,
                    right: 0,
                    width: 'min(92vw, 350px)',
                    maxHeight: 420,
                    overflowY: 'auto',
                    padding: 16,
                    zIndex: 60,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <strong style={{ fontSize: 14.5 }}>Notifikasi</strong>
                    {unread > 0 && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={markAllRead} style={{ padding: '4px 8px', fontSize: 12 }}>
                        <CheckCheck size={14} /> Tandai dibaca
                      </button>
                    )}
                  </div>
                  {notifs.length === 0 ? (
                    <div style={{ padding: '20px 0', textAlign: 'center', fontSize: 13, color: 'var(--ink-muted)' }}>
                      Belum ada notifikasi baru.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {notifs.map((n) => (
                        <div
                          key={n._id}
                          onClick={() => {
                            setBellOpen(false);
                            if (n.orderId) navigate(`/member/pesanan/${n.orderId}`);
                          }}
                          style={{
                            padding: 11,
                            borderRadius: 14,
                            background: n.isRead ? 'var(--bg-subtle)' : 'var(--brand-tint)',
                            cursor: n.orderId ? 'pointer' : 'default',
                          }}
                        >
                          <div style={{ fontSize: 13, fontWeight: 700 }}>{n.title}</div>
                          <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 2 }}>{n.message}</div>
                          <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 4 }}>{formatDateTime(n.createdAt)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <main className="member-main">
        <div className="container">
          <AnimatedOutlet />
        </div>
      </main>

      {/* Floating Liquid-Glass Bottom Dock (Mobile / Narrow Tab <= 820px ONLY) */}
      <div className="mobile-dock-wrap no-print" role="navigation" aria-label="Navigasi bawah member">
        <div className="mobile-dock">
          <NavLink to="/member" end className={({ isActive }) => `dock-item nav-has-pill ${isActive ? 'active' : ''}`}>
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="member-dock-pill" className="dock-liquid-pill" transition={SPRING_BOUNCY} />}
                <motion.span animate={isActive ? { y: -2, scale: 1.12 } : { y: 0, scale: 1 }} transition={SPRING_BOUNCY}><Home size={19} /></motion.span>
                <span>Beranda</span>
              </>
            )}
          </NavLink>
          <NavLink
            to="/member/pesanan"
            className={({ isActive }) => `dock-item nav-has-pill ${isActive || isPaymentRoute ? 'active' : ''}`}
          >
            {({ isActive }) => {
              const active = isActive || isPaymentRoute;
              return (
                <>
                  {active && <motion.span layoutId="member-dock-pill" className="dock-liquid-pill" transition={SPRING_BOUNCY} />}
                  <motion.span animate={active ? { y: -2, scale: 1.12 } : { y: 0, scale: 1 }} transition={SPRING_BOUNCY}><ShoppingBag size={19} /></motion.span>
                  <span>Pesanan</span>
                </>
              );
            }}
          </NavLink>
          <Link to="/member/pesan" className="dock-item" style={{ color: 'var(--brand-primary)', background: 'transparent' }} aria-label="Pesan Laundry Baru">
            <motion.div whileHover={{ rotate: 90, scale: 1.08 }} whileTap={{ scale: 0.88 }} transition={SPRING_BOUNCY} className="dock-orb">
              <Plus size={25} strokeWidth={2.5} />
            </motion.div>
            <span style={{ marginTop: 2, fontWeight: 800 }}>Pesan</span>
          </Link>
          <NavLink to="/member/chat" className={({ isActive }) => `dock-item nav-has-pill ${isActive ? 'active' : ''}`}>
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="member-dock-pill" className="dock-liquid-pill" transition={SPRING_BOUNCY} />}
                <motion.span animate={isActive ? { y: -2, scale: 1.12 } : { y: 0, scale: 1 }} transition={SPRING_BOUNCY}><MessageCircle size={19} /></motion.span>
                <span>Chat</span>
              </>
            )}
          </NavLink>
          <NavLink
            to="/member/profil"
            className={({ isActive }) =>
              `dock-item nav-has-pill ${isActive || location.pathname.startsWith('/member/alamat') || location.pathname.startsWith('/member/komplain') ? 'active' : ''}`
            }
          >
            {({ isActive }) => {
              const active = isActive || location.pathname.startsWith('/member/alamat') || location.pathname.startsWith('/member/komplain');
              return (
                <>
                  {active && <motion.span layoutId="member-dock-pill" className="dock-liquid-pill" transition={SPRING_BOUNCY} />}
                  <motion.span animate={active ? { y: -2, scale: 1.12 } : { y: 0, scale: 1 }} transition={SPRING_BOUNCY}><User size={19} /></motion.span>
                  <span>Profil</span>
                </>
              );
            }}
          </NavLink>
        </div>
      </div>
    </div>
  );
}
