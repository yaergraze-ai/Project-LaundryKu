import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, MapPin, Clock, Phone, Plus } from 'lucide-react';
import { AnimatedOutlet, BrandMark, ScrollProgressBar, SpringButton, SPRING_BOUNCY, SPRING_GENTLE } from '../components/MotionPrimitives.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { roleHomePath } from '../lib/format.js';

export function PublicLayout() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [failedAvatar, setFailedAvatar] = useState(null);

  const initials = (user?.name || 'LK')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'LK';

  const links = [
    { to: '/', label: 'Beranda', end: true },
    { to: '/layanan', label: 'Layanan' },
    { to: '/#cara-kerja', label: 'Cara Kerja', hash: true },
    { to: '/lacak', label: 'Lacak Resi' },
    { to: '/faq', label: 'Area & FAQ' },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <ScrollProgressBar />
      {/* FigCraft Floating Capsule Header (Page 02 Desktop & Page 09 Mobile) */}
      <header className="public-header-outer no-print">
        <div className="public-header-pill">
          <Link to="/" className="public-header-brand" onClick={() => setMenuOpen(false)}>
            <BrandMark size={34} />
          </Link>

          <nav className="nav-links public-nav-tray pub-desktop-only" aria-label="Navigasi utama">
            {links.map((item) =>
              item.hash ? (
                <Link key={item.to} to={item.to} className="nav-link">
                  {item.label}
                </Link>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-link nav-has-pill ${isActive ? 'active' : ''}`}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="public-nav-pill"
                          className="nav-liquid-pill"
                          transition={SPRING_BOUNCY}
                        />
                      )}
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              )
            )}
          </nav>

          <div className="public-header-actions pub-desktop-only">
            {isAuthenticated ? (
              <button
                type="button"
                className="portal-cta-btn btn-sheen"
                onClick={() => navigate(roleHomePath(user.role))}
              >
                {user?.avatarUrl && failedAvatar !== user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="portal-cta-avatar-img"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedAvatar(user.avatarUrl)}
                  />
                ) : (
                  <span className="portal-cta-avatar">{initials}</span>
                )}
                <span>Portal ({user.name.split(' ')[0]})</span>
              </button>
            ) : (
              <>
                <SpringButton className="btn btn-secondary btn-sm" onClick={() => navigate('/masuk')}>
                  Masuk
                </SpringButton>
                <SpringButton className="btn btn-primary btn-sm" onClick={() => navigate('/daftar')}>
                  <Plus size={14} strokeWidth={2.6} /> Pesan Laundry
                </SpringButton>
              </>
            )}
          </div>

          <div className="pub-mobile-actions">
            <button
              type="button"
              className="btn btn-soft btn-sm"
              style={{ padding: '7px 13px' }}
              onClick={() => {
                setMenuOpen(false);
                navigate(isAuthenticated ? roleHomePath(user.role) : '/masuk');
              }}
            >
              {isAuthenticated ? 'Portal' : 'Masuk'}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: 8, background: 'var(--bg-subtle)' }}
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Menu navigasi"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Sleek iOS Drop-Down Menu for Mobile & Narrow Chrome Tabs */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={SPRING_GENTLE}
              className="surface-card"
              style={{
                maxWidth: 1200,
                margin: '10px auto 0',
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              {links.map((item) =>
                item.hash ? (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className="nav-link"
                    style={{ display: 'block', padding: '11px 14px' }}
                  >
                    {item.label}
                  </Link>
                ) : (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                    style={{ display: 'block', padding: '11px 14px' }}
                  >
                    {item.label}
                  </NavLink>
                )
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}>
                {isAuthenticated ? (
                  <SpringButton
                    className="btn btn-primary btn-block"
                    style={{ gridColumn: '1 / -1' }}
                    onClick={() => {
                      setMenuOpen(false);
                      navigate(roleHomePath(user.role));
                    }}
                  >
                    Buka Portal Saya
                  </SpringButton>
                ) : (
                  <>
                    <SpringButton
                      className="btn btn-secondary btn-block"
                      onClick={() => {
                        setMenuOpen(false);
                        navigate('/masuk');
                      }}
                    >
                      Masuk
                    </SpringButton>
                    <SpringButton
                      className="btn btn-primary btn-block"
                      onClick={() => {
                        setMenuOpen(false);
                        navigate('/daftar');
                      }}
                    >
                      Daftar
                    </SpringButton>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main style={{ flex: 1 }}>
        <AnimatedOutlet />
      </main>

      <footer
        className="no-print"
        style={{
          marginTop: 64,
          background: '#11181C',
          color: '#E7E5DF',
          padding: '48px 0 30px',
        }}
      >
        <div className="container">
          <div className="grid-3" style={{ paddingBottom: 32, borderBottom: '1px solid rgba(255,255,255,0.09)' }}>
            <div>
              <BrandMark size={34} light />
              <p style={{ margin: '14px 0 0', fontSize: 13.5, color: '#9BA6AC', maxWidth: 320, lineHeight: 1.65 }}>
                Layanan binatu & perawatan pakaian Cirebon. 1 mesin 1 pelanggan, kurir jemput-antar tepat waktu, dan garansi rapi.
              </p>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: '#fff' }}>Outlet Pusat Cirebon</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5, color: '#9BA6AC' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <MapPin size={15} /> Jl. Kesambi No. 18, Kesambi, Kota Cirebon
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Clock size={15} /> Buka Setiap Hari · 07:00 – 21:00 WIB
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Phone size={15} /> 0812-3456-7890 (Outlet & WhatsApp)
                </span>
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: '#fff' }}>Navigasi Cepat</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5, color: '#9BA6AC' }}>
                <Link to="/layanan">Layanan & Tarif Resmi</Link>
                <Link to="/lacak">Lacak Status Resi</Link>
                <Link to="/faq">Area Jangkauan & FAQ</Link>
                <Link to="/privasi">Kebijakan Privasi</Link>
                <Link to="/syarat-ketentuan">Syarat & Ketentuan</Link>
                <Link to="/masuk">Masuk Member & Petugas</Link>
              </div>
            </div>
          </div>
          <div
            style={{
              paddingTop: 20,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: 10,
              fontSize: 12.5,
              color: '#737F86',
            }}
          >
            <span>© 2026 LaundryKu Cirebon · Layanan Antar-Jemput Pakaian</span>
            <span>Jl. Kesambi No. 18, Cirebon · Buka Setiap Hari 07.00 – 21.00 WIB</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
