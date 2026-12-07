import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, MapPin, Clock, Phone, ArrowRight } from 'lucide-react';
import { BrandMark, SpringButton, SPRING_GENTLE } from '../components/MotionPrimitives.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { roleHomePath } from '../lib/format.js';

export function PublicLayout() {
  const { isAuthenticated, user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { to: '/', label: 'Beranda', end: true },
    { to: '/layanan', label: 'Layanan & Harga' },
    { to: '/lacak', label: 'Lacak Resi' },
    { to: '/faq', label: 'FAQ' },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="public-header no-print">
        <div className="container public-header-inner">
          <Link to="/" onClick={() => setMenuOpen(false)}>
            <BrandMark subtitle="Cirebon · Jemput Antar" />
          </Link>

          <nav className="nav-links desktop-only" aria-label="Navigasi utama">
            {links.map((item) => (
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

          <div className="desktop-only" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isAuthenticated ? (
              <Link to={roleHomePath(user.role)}>
                <SpringButton className="btn btn-primary btn-sm">
                  Buka Portal ({user.name.split(' ')[0]})
                  <ArrowRight size={15} />
                </SpringButton>
              </Link>
            ) : (
              <>
                <Link to="/masuk">
                  <SpringButton className="btn btn-ghost btn-sm">Masuk</SpringButton>
                </Link>
                <Link to="/daftar">
                  <SpringButton className="btn btn-primary btn-sm">Pesan Sekarang</SpringButton>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setMenuOpen((v) => !v)}
            style={{ display: 'none' }}
            id="pub-mobile-toggle"
            aria-label="Menu"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <style>{`
            @media (max-width: 767px) {
              #pub-mobile-toggle { display: inline-flex !important; padding: 8px 10px; }
            }
          `}</style>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={SPRING_GENTLE}
              style={{
                overflow: 'hidden',
                background: 'var(--bg-surface)',
                borderBottom: '1px solid var(--border-hairline)',
              }}
            >
              <div className="container" style={{ padding: '14px 16px 20px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {links.map((item) => (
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
                ))}
                <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                  {isAuthenticated ? (
                    <Link to={roleHomePath(user.role)} style={{ flex: 1 }} onClick={() => setMenuOpen(false)}>
                      <SpringButton className="btn btn-primary btn-block">Buka Portal Saya</SpringButton>
                    </Link>
                  ) : (
                    <>
                      <Link to="/masuk" style={{ flex: 1 }} onClick={() => setMenuOpen(false)}>
                        <SpringButton className="btn btn-secondary btn-block">Masuk</SpringButton>
                      </Link>
                      <Link to="/daftar" style={{ flex: 1 }} onClick={() => setMenuOpen(false)}>
                        <SpringButton className="btn btn-primary btn-block">Daftar</SpringButton>
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main style={{ flex: 1 }}>
        <Outlet />
      </main>

      <footer
        className="no-print"
        style={{
          marginTop: 72,
          background: '#141715',
          color: '#E7E5DF',
          padding: '52px 0 32px',
        }}
      >
        <div className="container">
          <div className="grid-3" style={{ paddingBottom: 36, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 20, color: '#fff', marginBottom: 10 }}>
                Laundry<span style={{ color: '#6BD4BE' }}>Ku</span>
              </div>
              <p style={{ margin: 0, fontSize: 14, color: '#A5ACA7', maxWidth: 320, lineHeight: 1.65 }}>
                Perawatan pakaian modern di Cirebon dengan standar higienis 1 mesin 1 pelanggan, kurir jemput-antar tepat waktu, dan pembayaran digital transparan.
              </p>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: '#fff' }}>Outlet Pusat</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5, color: '#A5ACA7' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <MapPin size={15} /> Jl. Kesambi No. 18, Kesambi, Kota Cirebon
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Clock size={15} /> Buka Setiap Hari · 07:00 – 21:00 WIB
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Phone size={15} /> 0812-3456-7890 (WhatsApp & Outlet)
                </span>
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: '#fff' }}>Akses Cepat</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5, color: '#A5ACA7' }}>
                <Link to="/layanan">Daftar Layanan & Tarif</Link>
                <Link to="/lacak">Lacak Status Cucian</Link>
                <Link to="/faq">Pertanyaan Umum (FAQ)</Link>
                <Link to="/masuk">Masuk Member & Petugas</Link>
              </div>
            </div>
          </div>
          <div
            style={{
              paddingTop: 22,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: 10,
              fontSize: 12.5,
              color: '#828984',
            }}
          >
            <span>© 2026 LaundryKu Multi-Platform · S1 Teknik Informatika UMC (Kelompok 2)</span>
            <span>Express API · MongoDB Atlas · React · Android Kotlin Compose</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
