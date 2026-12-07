import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Package,
  Plus,
  MessageCircle,
  User,
  Bell,
  MapPin,
  LogOut,
  CheckCheck,
} from 'lucide-react';
import { BrandMark, SPRING_SNAPPY } from '../components/MotionPrimitives.jsx';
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
    const timer = setInterval(loadNotifications, 20000);
    return () => clearInterval(timer);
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

  const desktopLinks = [
    { to: '/member', label: 'Beranda', end: true },
    { to: '/member/pesan', label: 'Pesan Laundry' },
    { to: '/member/pesanan', label: 'Pesanan Saya' },
    { to: '/member/chat', label: 'Chat Outlet' },
    { to: '/member/alamat', label: 'Alamat' },
    { to: '/member/profil', label: 'Profil' },
  ];

  return (
    <div className="member-shell">
      <header className="member-topbar no-print">
        <div className="container" style={{ height: 66, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          <Link to="/member">
            <BrandMark subtitle="Portal Member" />
          </Link>

          <nav className="nav-links desktop-only" aria-label="Navigasi Member">
            {desktopLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ position: 'relative', padding: '8px 10px' }}
              onClick={() => setBellOpen((v) => !v)}
              aria-label="Notifikasi"
            >
              <Bell size={17} />
              {unread > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: -3,
                    right: -3,
                    minWidth: 18,
                    height: 18,
                    borderRadius: 99,
                    background: 'var(--accent-terracotta)',
                    color: '#fff',
                    fontSize: 10.5,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 4px',
                  }}
                >
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm desktop-only"
              onClick={() => {
                logout();
                navigate('/masuk');
              }}
              title="Keluar"
            >
              <LogOut size={16} />
              Keluar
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
                            padding: 10,
                            borderRadius: 12,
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
          <Outlet />
        </div>
      </main>

      {/* Mobile Floating Liquid-Glass Dock — Member Mobile (<768px) ONLY */}
      <div className="mobile-dock-wrap no-print" role="navigation" aria-label="Navigasi bawah member">
        <div className="mobile-dock">
          <NavLink to="/member" end className={({ isActive }) => `dock-item ${isActive ? 'active' : ''}`}>
            <Home size={20} />
            <span>Beranda</span>
          </NavLink>
          <NavLink to="/member/pesanan" className={({ isActive }) => `dock-item ${isActive ? 'active' : ''}`}>
            <Package size={20} />
            <span>Pesanan</span>
          </NavLink>
          <Link to="/member/pesan" className="dock-item" style={{ color: 'var(--brand-primary)' }} aria-label="Pesan Laundry Baru">
            <motion.div whileTap={{ scale: 0.9 }} transition={SPRING_SNAPPY} className="dock-orb">
              <Plus size={25} strokeWidth={2.5} />
            </motion.div>
            <span style={{ marginTop: 2, fontWeight: 700 }}>Pesan</span>
          </Link>
          <NavLink to="/member/chat" className={({ isActive }) => `dock-item ${isActive ? 'active' : ''}`}>
            <MessageCircle size={20} />
            <span>Chat</span>
          </NavLink>
          <NavLink
            to="/member/profil"
            className={({ isActive }) =>
              `dock-item ${isActive || location.pathname.startsWith('/member/alamat') ? 'active' : ''}`
            }
          >
            <User size={20} />
            <span>Profil</span>
          </NavLink>
        </div>
      </div>
    </div>
  );
}
