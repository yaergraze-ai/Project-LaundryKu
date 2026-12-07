import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  Sparkles,
  ShoppingBag,
  Truck,
  CreditCard,
  ChevronRight,
  Star,
} from 'lucide-react';
import { PageTransition, SpringButton, SPRING_GENTLE } from '../../components/MotionPrimitives.jsx';
import { PaymentLogo } from '../../components/PaymentLogo.jsx';
import { api } from '../../lib/api.js';
import { formatRupiah } from '../../lib/format.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState({ averageRating: 4.9, totalReviews: 0 });
  const [quickTicket, setQuickTicket] = useState('LDR-261207-4821');

  useEffect(() => {
    api.get('/api/services').then((r) => setServices((r.data || []).slice(0, 6))).catch(() => {});
    api
      .get('/api/reviews')
      .then((r) => {
        setReviews((r.data || []).slice(0, 3));
        if (r.summary) setRatingSummary(r.summary);
      })
      .catch(() => {});
  }, []);

  const handleQuickTrack = (e) => {
    e.preventDefault();
    const code = quickTicket.trim().toUpperCase();
    navigate(code ? `/lacak?code=${encodeURIComponent(code)}` : '/lacak');
  };

  return (
    <PageTransition>
      {/* HERO SECTION — Matches FigCraft Page 02 (Desktop) & Page 09 (Mobile) */}
      <section style={{ padding: 'clamp(16px, 3vw, 34px) 0 clamp(28px, 4vw, 48px)' }}>
        <div className="container">
          <div className="hero-grid">
            {/* Left Copy + Inline Quick Tracker + Metrics */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <span
                  className="badge badge-teal"
                  style={{ fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase', padding: '6px 13px' }}
                >
                  ANTAR-JEMPUT CIREBON · EXPRESS 6 JAM
                </span>
              </div>

              <h1
                className="font-display"
                style={{
                  margin: 0,
                  fontSize: 'clamp(32px, 4.4vw, 52px)',
                  lineHeight: 1.07,
                  fontWeight: 800,
                  color: 'var(--ink-primary)',
                }}
              >
                Cucian bersih, rapi, dijemput ke rumah.
              </h1>

              <p
                style={{
                  margin: 0,
                  fontSize: 'clamp(14.5px, 1.4vw, 16px)',
                  color: 'var(--ink-secondary)',
                  maxWidth: 480,
                  lineHeight: 1.62,
                }}
              >
                Pesan antar-jemput dalam hitungan detik, pantau progres langsung dari Web & HP, lalu bayar instan lewat 14 kanal Midtrans & COD.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link to={isAuthenticated ? '/member/pesan' : '/daftar'}>
                  <SpringButton className="btn btn-primary btn-lg">Pesan Penjemputan</SpringButton>
                </Link>
                <Link to="/layanan">
                  <SpringButton className="btn btn-secondary btn-lg">Lihat Tarif</SpringButton>
                </Link>
              </div>

              {/* Inline Quick Ticket Tracker Pill (FigCraft Page 02 & 09) */}
              <form onSubmit={handleQuickTrack} className="hero-track-bar">
                <Search size={17} color="var(--ink-muted)" style={{ flexShrink: 0 }} />
                <input
                  type="text"
                  value={quickTicket}
                  onChange={(e) => setQuickTicket(e.target.value)}
                  placeholder="Cek resi: LDR-261207-4821"
                  aria-label="Masukkan nomor resi"
                />
                <SpringButton type="submit" className="btn btn-soft btn-sm" style={{ padding: '9px 16px' }}>
                  Lacak Resi
                </SpringButton>
              </form>

              {/* 3 Stat Metrics */}
              <div className="hero-metrics">
                <div className="hero-metric-item">
                  <div className="tabular font-display" style={{ fontSize: 'clamp(15px, 2vw, 22px)', fontWeight: 800, whiteSpace: 'nowrap' }}>
                    {ratingSummary.averageRating} / 5.0
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 600 }}>Rating</div>
                </div>
                <div className="hero-metric-item">
                  <div className="tabular font-display" style={{ fontSize: 'clamp(15px, 2vw, 22px)', fontWeight: 800, whiteSpace: 'nowrap' }}>
                    6 Jam
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 600 }}>Express</div>
                </div>
                <div className="hero-metric-item">
                  <div className="tabular font-display" style={{ fontSize: 'clamp(15px, 2vw, 22px)', fontWeight: 800, whiteSpace: 'nowrap' }}>
                    14 Kanal
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 600 }}>Midtrans</div>
                </div>
              </div>
            </div>

            {/* Right Editorial Hero Photo with Live Activity Glass Pill OVERLAID INSIDE (FigCraft Page 02 & 09) */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_GENTLE}
              style={{
                position: 'relative',
                borderRadius: 28,
                overflow: 'hidden',
                boxShadow: 'var(--shadow-float)',
                border: '1px solid rgba(17, 24, 28, 0.08)',
                aspectRatio: '4 / 3.25',
                minHeight: 245,
                background: '#DDD8CE',
              }}
            >
              <img
                src="/images/hero-linen-atelier.jpg"
                alt="Tumpukan pakaian linen rapi hasil perawatan LaundryKu"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              {/* Bottom subtle scrim for glass card readability */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, transparent 52%, rgba(17, 24, 28, 0.28) 100%)',
                  pointerEvents: 'none',
                }}
              />
              {/* Floating Liquid-Glass Live Activity Inside Bottom-Left */}
              <div
                className="surface-glass"
                style={{
                  position: 'absolute',
                  left: 14,
                  right: 14,
                  bottom: 14,
                  maxWidth: 340,
                  borderRadius: 20,
                  padding: '13px 15px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 13,
                    background: 'var(--brand-tint)',
                    color: 'var(--brand-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Sparkles size={19} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    Sedang Dicuci · 17:00 WIB
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    LDR-261207-4821 · Cuci Express 4 kg
                  </div>
                  <div style={{ marginTop: 7, height: 5, borderRadius: 99, background: 'rgba(17, 24, 28, 0.1)', overflow: 'hidden' }}>
                    <div style={{ width: '68%', height: '100%', borderRadius: 99, background: 'var(--brand-primary)' }} />
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FEATURED SERVICES — Photo Scrim Cards (FigCraft Page 02) */}
      <section style={{ padding: '18px 0 36px' }}>
        <div className="container">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--brand-primary)', marginBottom: 4 }}>
                LAYANAN UNGGULAN
              </div>
              <h2 style={{ margin: 0, fontSize: 'clamp(22px, 2.8vw, 30px)', fontWeight: 800 }}>
                Tarif transparan, sinkron Web & Mobile
              </h2>
            </div>
            <Link to="/layanan">
              <SpringButton className="btn btn-secondary btn-sm">
                <ChevronRight size={15} /> Semua Layanan
              </SpringButton>
            </Link>
          </div>

          <div className="grid-3">
            {services.slice(0, 3).map((svc) => (
              <div key={svc._id} className="service-photo-card">
                <div className="service-photo-cover">
                  <img src={`/images/${svc.imageKey || 'service-express-shirt.jpg'}`} alt={svc.name} />
                  <div className="service-photo-scrim">
                    <span className="service-eta-chip">{svc.etaHours} Jam · {svc.category}</span>
                    <div className="service-photo-title">{svc.name}</div>
                  </div>
                </div>
                <div style={{ padding: '16px 18px 18px', flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)', flex: 1, lineHeight: 1.5 }}>
                    {svc.description}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <div>
                      <span className="tabular font-display" style={{ fontSize: 19, fontWeight: 800, color: 'var(--ink-primary)' }}>
                        {formatRupiah(svc.price)}
                      </span>
                      <span style={{ fontSize: 12.5, color: 'var(--ink-muted)', fontWeight: 600 }}> / {svc.unit}</span>
                    </div>
                    <Link to={isAuthenticated ? `/member/pesan?serviceId=${svc._id}` : '/daftar'}>
                      <SpringButton className="btn btn-primary btn-sm">Pesan</SpringButton>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4-STEP HORIZONTAL PROCESS STRIP (FigCraft Page 02 Bottom Bar) */}
      <section id="cara-kerja" style={{ padding: '10px 0 34px' }}>
        <div className="container">
          <div className="steps-strip">
            {[
              [ShoppingBag, 'Pesan dari Web / HP', 'Pilih paket & slot jemput kurir'],
              [Truck, 'Kurir Menjemput', 'Notifikasi & lacak langsung'],
              [Sparkles, 'Cuci & Setrika Uap', 'Standar higienis 1 mesin 1 pelanggan'],
              [CreditCard, 'Bayar & Selesai', '14 kanal Midtrans atau COD'],
            ].map(([Icon, title, sub]) => (
              <div key={title} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 14,
                    background: 'var(--brand-tint)',
                    color: 'var(--brand-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={19} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--ink-primary)' }}>{title}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 1 }}>{sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* REAL PAYMENT LOGOS STRIP */}
      <section style={{ padding: '8px 0 32px' }}>
        <div className="container">
          <div className="surface-card-sm" style={{ padding: '20px 22px', textAlign: 'center' }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>
              Didukung 14 Kanal Pembayaran Midtrans + Bayar di Tempat (COD)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 7 }}>
              {['qris', 'dana', 'gopay', 'ovo', 'shopeepay', 'va_bca', 'va_mandiri', 'va_bni', 'va_bri', 'va_permata', 'va_cimb', 'va_bsi', 'alfamart', 'indomaret', 'akulaku', 'kredivo', 'cod'].map((ch) => (
                <PaymentLogo key={ch} channel={ch} size="sm" />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PUBLISHED REVIEWS */}
      {reviews.length > 0 && (
        <section style={{ padding: '8px 0 12px' }}>
          <div className="container">
            <h2 style={{ margin: '0 0 16px', fontSize: 'clamp(20px, 2.4vw, 26px)', fontWeight: 800 }}>
              Ulasan Pelanggan Terverifikasi
            </h2>
            <div className="grid-3">
              {reviews.map((rev) => (
                <div key={rev._id} className="surface-card-sm" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', gap: 3, marginBottom: 10 }}>
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} size={15} fill="#D99B26" color="#D99B26" />
                    ))}
                  </div>
                  <p style={{ margin: '0 0 14px', fontSize: 14, color: 'var(--ink-primary)', lineHeight: 1.6 }}>
                    “{rev.comment}”
                  </p>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>{rev.customerName}</div>
                  {rev.serviceSummary && (
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{rev.serviceSummary}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </PageTransition>
  );
}
