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
  MessageSquareText,
} from 'lucide-react';
import {
  PageTransition,
  AnimatedCard,
  SwipeCarousel,
  SpringButton,
  SPRING_GENTLE,
} from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { CATEGORY_LABELS, formatRupiah } from '../../lib/format.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState({ averageRating: 4.9, totalReviews: 0 });
  const [quickTicket, setQuickTicket] = useState('');

  useEffect(() => {
    api.get('/api/services').then((r) => setServices(r.data || [])).catch(() => {});
    api
      .get('/api/reviews')
      .then((r) => {
        setReviews((r.data || []).slice(0, 8));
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
      {/* HERO SECTION — Apple Editorial + Ambient Mesh + Live Activity Glass Pill */}
      <section style={{ padding: 'clamp(16px, 3vw, 34px) 0 clamp(28px, 4vw, 48px)' }}>
        <div className="container">
          <div className="hero-grid">
            {/* Left Copy + Inline Quick Tracker + Metrics */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_GENTLE}
              style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
            >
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
                Pesan antar-jemput dalam hitungan detik, pantau status cucian kapan saja, lalu bayar praktis lewat QRIS, transfer bank, atau tunai di tempat.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link to={isAuthenticated ? '/member/pesan' : '/daftar'}>
                  <SpringButton className="btn btn-primary btn-lg">Pesan Penjemputan</SpringButton>
                </Link>
                <Link to="/layanan">
                  <SpringButton className="btn btn-secondary btn-lg">Lihat Tarif</SpringButton>
                </Link>
              </div>

              {/* Inline Quick Ticket Tracker Pill */}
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

              {/* 3 Interactive Stat Metrics */}
              <div className="hero-metrics">
                {reviews.length > 0 ? (
                  <a href="#ulasan" className="hero-metric-item hero-metric-link">
                    <div className="tabular font-display" style={{ fontSize: 'clamp(15px, 2vw, 22px)', fontWeight: 800, whiteSpace: 'nowrap' }}>
                      {ratingSummary.averageRating} / 5.0
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 600 }}>Rating Pelanggan</div>
                  </a>
                ) : (
                  <Link to="/faq" className="hero-metric-item hero-metric-link">
                    <div className="tabular font-display" style={{ fontSize: 'clamp(15px, 2vw, 22px)', fontWeight: 800, whiteSpace: 'nowrap' }}>
                      {ratingSummary.averageRating} / 5.0
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 600 }}>Rating</div>
                  </Link>
                )}
                <Link to="/layanan" className="hero-metric-item hero-metric-link">
                  <div className="tabular font-display" style={{ fontSize: 'clamp(15px, 2vw, 22px)', fontWeight: 800, whiteSpace: 'nowrap' }}>
                    6 Jam
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 600 }}>Express</div>
                </Link>
                <Link to={isAuthenticated ? '/member/pesan' : '/daftar'} className="hero-metric-item hero-metric-link">
                  <div className="tabular font-display" style={{ fontSize: 'clamp(15px, 2vw, 22px)', fontWeight: 800, whiteSpace: 'nowrap' }}>
                    Gratis Ongkir
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 600 }}>Mulai Rp 50rb</div>
                </Link>
              </div>
            </motion.div>

            {/* Right Editorial Hero Photo with Live Activity Glass Pill OVERLAID INSIDE */}
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={SPRING_GENTLE}
              whileHover={{ scale: 1.01 }}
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
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, transparent 52%, rgba(17, 24, 28, 0.28) 100%)',
                  pointerEvents: 'none',
                }}
              />
              <Link to="/lacak" aria-label="Buka halaman Lacak Status Resi">
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.18, ...SPRING_GENTLE }}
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
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: '68%' }}
                        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
                        style={{ height: '100%', borderRadius: 99, background: 'var(--brand-primary)' }}
                      />
                    </div>
                  </div>
                </motion.div>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FEATURED SERVICES — Smooth Swipeable Carousel with Photo Scrim & Glow */}
      <section style={{ padding: '18px 0 34px' }}>
        <div className="container">
          <SwipeCarousel
            subtitle="LAYANAN UNGGULAN · GESER KARTU"
            title="Pilihan Paket & Daftar Harga"
            itemMinWidth={292}
            action={
              <Link to="/layanan">
                <SpringButton className="btn btn-secondary btn-sm">
                  <ChevronRight size={15} /> Semua
                </SpringButton>
              </Link>
            }
          >
            {services.map((svc, idx) => (
              <AnimatedCard
                key={svc._id}
                delay={Math.min(idx * 0.05, 0.25)}
                hoverable
                className="service-photo-card card-glow"
              >
                <Link to={isAuthenticated ? `/member/pesan?serviceId=${svc._id}` : '/layanan'} className="service-photo-cover" style={{ display: 'block' }}>
                  <img src={`/images/${svc.imageKey || 'service-express-shirt.jpg'}`} alt={svc.name} />
                  <div className="service-photo-scrim">
                    <span className="service-eta-chip">{svc.etaHours} Jam · {CATEGORY_LABELS[svc.category] || svc.category}</span>
                    <div className="service-photo-title">{svc.name}</div>
                  </div>
                </Link>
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
              </AnimatedCard>
            ))}
          </SwipeCarousel>
        </div>
      </section>

      {/* 4-STEP HORIZONTAL PROCESS STRIP — Each step links directly to its feature */}
      <section id="cara-kerja" style={{ padding: '8px 0 32px' }}>
        <div className="container">
          <AnimatedCard className="steps-strip card-glow">
            {[
              [ShoppingBag, 'Pesan Cepat', 'Pilih paket, titik jemput & jadwal kurir', isAuthenticated ? '/member/pesan' : '/daftar'],
              [Truck, 'Kurir Menjemput', 'Notifikasi & pantau progres cucian', '/lacak'],
              [Sparkles, 'Cuci & Setrika Uap', 'Standar higienis 1 mesin 1 pelanggan', '/layanan'],
              [CreditCard, 'Bayar & Garansi', 'QRIS, transfer bank, COD & garansi rapi', '/faq'],
            ].map(([Icon, title, sub, to]) => (
              <Link key={title} to={to} className="step-strip-link">
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    background: 'linear-gradient(145deg, var(--brand-tint) 0%, #FFFFFF 100%)',
                    border: '1px solid rgba(21,97,86,0.14)',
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
              </Link>
            ))}
          </AnimatedCard>
        </div>
      </section>

      {/* PUBLISHED REVIEWS — Balanced Grid for <= 3 reviews, SwipeCarousel when > 3 */}
      {reviews.length > 0 && (
        <section id="ulasan" style={{ padding: '6px 0 18px' }}>
          <div className="container">
            {reviews.length <= 3 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--brand-primary)', marginBottom: 4 }}>
                    TESTIMONI TERVERIFIKASI
                  </div>
                  <h2 style={{ margin: 0, fontSize: 'clamp(20px, 2.8vw, 28px)', fontWeight: 800 }}>Ulasan Pelanggan LaundryKu</h2>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
                  {reviews.map((rev, idx) => (
                    <AnimatedCard
                      key={rev._id}
                      delay={Math.min(idx * 0.05, 0.2)}
                      className="surface-card-sm card-glow"
                      style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}
                    >
                      <div style={{ display: 'flex', gap: 3 }}>
                        {Array.from({ length: rev.rating }).map((_, starIdx) => (
                          <Star key={starIdx} size={15} fill="#D99B26" color="#D99B26" />
                        ))}
                      </div>
                      <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-primary)', lineHeight: 1.6, flex: 1 }}>
                        “{rev.comment}”
                      </p>
                      {rev.adminReply && (
                        <div
                          style={{
                            padding: '10px 12px',
                            borderRadius: 13,
                            background: 'var(--brand-tint)',
                            fontSize: 12.5,
                            color: 'var(--ink-primary)',
                            lineHeight: 1.45,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 800, color: 'var(--brand-primary)', fontSize: 11.5, marginBottom: 3 }}>
                            <MessageSquareText size={13} /> Balasan Outlet LaundryKu
                          </div>
                          {rev.adminReply}
                        </div>
                      )}
                      <div style={{ paddingTop: 6, borderTop: '1px solid var(--border-hairline)' }}>
                        <div style={{ fontSize: 13.5, fontWeight: 700 }}>{rev.customerName}</div>
                        {rev.serviceSummary && (
                          <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{rev.serviceSummary}</div>
                        )}
                      </div>
                    </AnimatedCard>
                  ))}
                </div>
              </div>
            ) : (
              <SwipeCarousel
                subtitle="TESTIMONI TERVERIFIKASI"
                title="Ulasan Pelanggan LaundryKu"
                itemMinWidth={300}
              >
                {reviews.map((rev, idx) => (
                  <AnimatedCard
                    key={rev._id}
                    delay={Math.min(idx * 0.05, 0.2)}
                    className="surface-card-sm card-glow"
                    style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}
                  >
                    <div style={{ display: 'flex', gap: 3 }}>
                      {Array.from({ length: rev.rating }).map((_, starIdx) => (
                        <Star key={starIdx} size={15} fill="#D99B26" color="#D99B26" />
                      ))}
                    </div>
                    <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-primary)', lineHeight: 1.6, flex: 1 }}>
                      “{rev.comment}”
                    </p>
                    {rev.adminReply && (
                      <div
                        style={{
                          padding: '10px 12px',
                          borderRadius: 13,
                          background: 'var(--brand-tint)',
                          fontSize: 12.5,
                          color: 'var(--ink-primary)',
                          lineHeight: 1.45,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 800, color: 'var(--brand-primary)', fontSize: 11.5, marginBottom: 3 }}>
                          <MessageSquareText size={13} /> Balasan Outlet LaundryKu
                        </div>
                        {rev.adminReply}
                      </div>
                    )}
                    <div style={{ paddingTop: 6, borderTop: '1px solid var(--border-hairline)' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>{rev.customerName}</div>
                      {rev.serviceSummary && (
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{rev.serviceSummary}</div>
                      )}
                    </div>
                  </AnimatedCard>
                ))}
              </SwipeCarousel>
            )}
          </div>
        </section>
      )}
    </PageTransition>
  );
}
