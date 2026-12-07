import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  Truck,
  Sparkles,
  Star,
  CheckCircle2,
  Search,
} from 'lucide-react';
import { PageTransition, SpringButton, SPRING_GENTLE } from '../../components/MotionPrimitives.jsx';
import { PaymentLogo } from '../../components/PaymentLogo.jsx';
import { api } from '../../lib/api.js';
import { formatRupiah } from '../../lib/format.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const [services, setServices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState({ averageRating: 4.9, totalReviews: 0 });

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

  return (
    <PageTransition>
      {/* Hero Section */}
      <section style={{ padding: '44px 0 56px' }}>
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
              gap: 36,
              alignItems: 'center',
            }}
          >
            <div>
              <div className="badge badge-teal" style={{ marginBottom: 16 }}>
                <Sparkles size={13} /> Gratis Ongkir Jemput-Antar ≥ Rp 50.000
              </div>
              <h1
                className="font-display"
                style={{
                  margin: 0,
                  fontSize: 'clamp(34px, 5vw, 54px)',
                  lineHeight: 1.08,
                  fontWeight: 600,
                  color: 'var(--ink-primary)',
                }}
              >
                Pakaian bersih, wangi, dan rapi tanpa repot keluar rumah.
              </h1>
              <p
                style={{
                  margin: '18px 0 26px',
                  fontSize: 16,
                  color: 'var(--ink-secondary)',
                  maxWidth: 500,
                  lineHeight: 1.65,
                }}
              >
                Kurir LaundryKu menjemput langsung ke depan pintu Anda di Cirebon, mencuci terpisah 1 mesin per pelanggan, hingga mengantar kembali dalam kondisi wangi dan siap pakai.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <Link to={isAuthenticated ? '/member/pesan' : '/daftar'}>
                  <SpringButton className="btn btn-primary btn-lg">
                    Pesan Jemput Sekarang
                    <ArrowRight size={17} />
                  </SpringButton>
                </Link>
                <Link to="/lacak">
                  <SpringButton className="btn btn-secondary btn-lg">
                    <Search size={16} />
                    Lacak Resi
                  </SpringButton>
                </Link>
              </div>

              <div
                style={{
                  marginTop: 28,
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 20,
                  fontSize: 13.5,
                  color: 'var(--ink-secondary)',
                  fontWeight: 600,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Star size={16} fill="#D99B26" color="#D99B26" />
                  <span className="tabular">{ratingSummary.averageRating}/5</span> Rating Pelanggan
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={16} color="var(--brand-primary)" />
                  Express 6 Jam
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={16} color="var(--brand-primary)" />
                  1 Mesin 1 Pelanggan
                </span>
              </div>
            </div>

            {/* Hero Photography + Floating iOS Live Activity Glass Widget */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_GENTLE}
              style={{ position: 'relative' }}
            >
              <div
                style={{
                  borderRadius: 28,
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-float)',
                  border: '1px solid var(--border-hairline)',
                  aspectRatio: '4 / 3.3',
                  background: '#E5E1D8',
                }}
              >
                <img
                  src="/images/hero-linen-atelier.jpg"
                  alt="Tumpukan pakaian linen rapi hasil perawatan LaundryKu"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              {/* Floating Liquid-Glass Live Activity */}
              <div
                className="surface-glass"
                style={{
                  position: 'relative',
                  marginTop: -46,
                  marginLeft: 18,
                  marginRight: 18,
                  borderRadius: 22,
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: 'var(--brand-primary)',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Truck size={19} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink-primary)' }}>
                      Lacak Pesanan Real-Time
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                      Jemput Kurir · Cuci · Setrika Uap · Antar
                    </div>
                  </div>
                </div>
                <span className="badge badge-success">Aktif 07–21</span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Popular Services Section */}
      <section style={{ padding: '44px 0' }}>
        <div className="container">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14, marginBottom: 24 }}>
            <div>
              <span className="badge badge-neutral" style={{ marginBottom: 8 }}>Layanan Terfavorit</span>
              <h2 className="font-display" style={{ margin: 0, fontSize: 32, fontWeight: 600 }}>
                Tarif transparan, kualitas premium.
              </h2>
            </div>
            <Link to="/layanan" style={{ color: 'var(--brand-primary)', fontWeight: 700, fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              Lihat Semua Layanan <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid-3">
            {services.map((svc) => (
              <div
                key={svc._id}
                className="surface-card"
                style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
              >
                <div style={{ height: 158, background: '#EAE7E0', overflow: 'hidden', position: 'relative' }}>
                  <img
                    src={`/images/${svc.imageKey || 'service-express-shirt.jpg'}`}
                    alt={svc.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  {svc.isPopular && (
                    <span
                      className="badge badge-teal"
                      style={{ position: 'absolute', top: 12, left: 12, background: 'rgba(255,255,255,0.92)' }}
                    >
                      Favorit
                    </span>
                  )}
                </div>
                <div style={{ padding: 18, flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{svc.name}</div>
                    <span className="badge badge-neutral" style={{ fontSize: 11 }}>{svc.etaHours} jam</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-muted)', flex: 1 }}>{svc.description}</p>
                  <div
                    style={{
                      marginTop: 8,
                      paddingTop: 12,
                      borderTop: '1px solid var(--border-hairline)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <span className="tabular" style={{ fontSize: 18, fontWeight: 800, color: 'var(--brand-primary)' }}>
                        {formatRupiah(svc.price)}
                      </span>
                      <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}> / {svc.unit}</span>
                    </div>
                    <Link to={isAuthenticated ? `/member/pesan?serviceId=${svc._id}` : '/daftar'}>
                      <SpringButton className="btn btn-soft btn-sm">Pesan</SpringButton>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works + Courier Photography */}
      <section style={{ padding: '44px 0' }}>
        <div className="container">
          <div className="surface-card" style={{ padding: 'clamp(22px, 4vw, 40px)' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
                gap: 32,
                alignItems: 'center',
              }}
            >
              <div style={{ borderRadius: 22, overflow: 'hidden', aspectRatio: '4 / 3' }}>
                <img
                  src="/images/illustration-courier-pickup.jpg"
                  alt="Kurir LaundryKu menjemput dan mengantar pakaian pelanggan"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div>
                <span className="badge badge-terracotta" style={{ marginBottom: 10 }}>3 Langkah Mudah</span>
                <h2 className="font-display" style={{ margin: '0 0 18px', fontSize: 30, fontWeight: 600 }}>
                  Dari keranjang cucian hingga rapi di lemari.
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {[
                    ['1. Pilih Layanan & Jadwal Jemput', 'Tentukan paket kiloan, express, sepatu, atau bedcover dan pilih slot waktu kurir.'],
                    ['2. Proses Higienis & Pantau Real-Time', 'Setiap perubahan status dari jemput, cuci, setrika, hingga siap antar muncul langsung di aplikasi.'],
                    ['3. Bayar Fleksibel & Kumpulkan Poin', 'Bayar instan lewat QRIS (DANA, GoPay, OVO, ShopeePay), 7 Bank VA, Alfamart/Indomaret, atau COD.'],
                  ].map(([title, desc]) => (
                    <div key={title} style={{ display: 'flex', gap: 12 }}>
                      <CheckCircle2 size={20} color="var(--brand-primary)" style={{ flexShrink: 0, marginTop: 2 }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 15 }}>{title}</div>
                        <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginTop: 2 }}>{desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Real Payment Channels Strip */}
      <section style={{ padding: '26px 0' }}>
        <div className="container">
          <div className="surface-card-sm" style={{ padding: '22px 24px', textAlign: 'center' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>
              Didukung 14 Kanal Pembayaran Digital Terverifikasi + Tunai COD
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
              {['qris', 'dana', 'gopay', 'ovo', 'shopeepay', 'va_bca', 'va_mandiri', 'va_bni', 'va_bri', 'va_permata', 'va_cimb', 'va_bsi', 'alfamart', 'indomaret', 'akulaku', 'kredivo', 'cod'].map((ch) => (
                <PaymentLogo key={ch} channel={ch} size="sm" />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Real Published Reviews */}
      {reviews.length > 0 && (
        <section style={{ padding: '36px 0 12px' }}>
          <div className="container">
            <h2 className="font-display" style={{ margin: '0 0 20px', fontSize: 28, fontWeight: 600 }}>
              Kata pelanggan setia LaundryKu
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
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{rev.customerName}</div>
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
