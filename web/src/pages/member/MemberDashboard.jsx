import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Tag, MapPin, ChevronRight, CreditCard, Package, ShieldAlert, Sparkles } from 'lucide-react';
import {
  PageTransition,
  AnimatedCard,
  SwipeCarousel,
  SpringButton,
  OrderStatusBadge,
  PaymentStatusBadge,
  EmptyState,
  SkeletonBlock,
  SPRING_SNAPPY,
} from '../../components/MotionPrimitives.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { formatRupiah, formatVoucherExpiry, ORDER_STATUS_META } from '../../lib/format.js';

export function MemberDashboard() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    refreshUser();
    Promise.all([
      api.get('/api/orders').then((r) => setOrders(r.data || [])),
      api.get('/api/services').then((r) => setServices(r.data || [])),
      api.get('/api/vouchers').then((r) => setVouchers(r.data || [])),
    ])
      .catch((err) => showToast(err.message || 'Gagal memuat beranda member.', 'error'))
      .finally(() => setLoading(false));
  }, [refreshUser, showToast]);

  const activeOrders = orders.filter((o) => !['selesai', 'dibatalkan'].includes(o.status));
  const featured = activeOrders[0] || null;
  const stageStep = ORDER_STATUS_META[featured?.status]?.step || 4;
  const stagePct = Math.min(100, Math.max(18, Math.round((stageStep / 8) * 100)));
  const defaultAddr = user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0];

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        {/* iOS Large Title Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink-muted)' }}>
              Selamat datang, {user?.name?.split(' ')[0]}
            </div>
            <h1 style={{ margin: '2px 0 0', fontSize: 'clamp(26px, 3.2vw, 34px)', fontWeight: 800 }}>Beranda</h1>
          </div>
          <Link to="/member/pesan">
            <SpringButton className="btn btn-primary btn-sm">
              <Plus size={15} strokeWidth={2.6} /> Pesan Laundry
            </SpringButton>
          </Link>
        </div>

        {/* Full-Width Forest Teal LIVE Activity Hero Card */}
        {featured ? (
          <motion.div whileHover={{ y: -3 }} transition={SPRING_SNAPPY}>
            <Link to={`/member/pesanan/${featured._id}`} className="wallet-pass wallet-pass-qris" style={{ display: 'block' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ padding: '4px 10px', borderRadius: 99, background: 'rgba(255,255,255,0.18)', fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  LIVE · {ORDER_STATUS_META[featured.status]?.label || featured.status}
                </span>
                <span className="tabular" style={{ fontSize: 13.5, fontWeight: 700, opacity: 0.92 }}>
                  {formatRupiah(featured.grandTotal || featured.totalAmount)}
                </span>
              </div>

              <div style={{ fontSize: 'clamp(19px, 2.4vw, 23px)', fontWeight: 800, marginTop: 12 }}>
                {featured.items.map((i) => `${i.serviceName} · ${i.qty} ${i.unit}`).join(', ')}
              </div>
              <div style={{ fontSize: 13, opacity: 0.84, marginTop: 3 }}>
                {featured.ticketCode} · {featured.paymentStatus === 'lunas' ? 'Lunas Terverifikasi' : 'Menunggu Pembayaran'}
              </div>

              <div style={{ marginTop: 18 }}>
                <div style={{ position: 'relative', height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.22)', overflow: 'hidden' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${stagePct}%` }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    style={{ height: '100%', borderRadius: 99, background: '#8CF0DA' }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, opacity: 0.85, marginTop: 7, fontWeight: 600 }}>
                  <span>Jemput</span>
                  <span>Cuci</span>
                  <span>Setrika</span>
                  <span>Antar</span>
                </div>
              </div>
            </Link>
          </motion.div>
        ) : (
          <AnimatedCard className="wallet-pass wallet-pass-qris rewards-hero-card">
            <Link to="/member/poin" className="rewards-hero-main">
              <div className="rewards-hero-badges">
                <span className="rewards-hero-tier-pill">
                  <Sparkles size={12} strokeWidth={2.4} />
                  LAUNDRYKU REWARDS · {(user?.tier || 'Bronze').toUpperCase()}
                </span>
                {vouchers.length > 0 && (
                  <span className="rewards-hero-voucher-pill">
                    <Tag size={11} strokeWidth={2.4} />
                    {vouchers.length} Voucher Aktif
                  </span>
                )}
              </div>

              <div className="rewards-hero-points tabular">
                <span className="rewards-hero-points-num">{user?.points || 0}</span>
                <span className="rewards-hero-points-unit">Poin</span>
              </div>

              <p className="rewards-hero-desc">
                Gratis ongkir mulai Rp 50.000 · Tukar poin jadi potongan harga
              </p>
            </Link>

            <div className="rewards-hero-actions">
              <Link to="/member/poin" className="btn rewards-hero-ghost-btn">
                Lihat Voucher &amp; Poin <ChevronRight size={15} />
              </Link>
              <Link to="/member/pesan">
                <SpringButton className="btn rewards-hero-cta-btn">
                  <Plus size={16} strokeWidth={2.5} /> Pesan Sekarang
                </SpringButton>
              </Link>
            </div>
          </AnimatedCard>
        )}

        {/* Layanan Populer — Smooth Swipeable Photo Overlay Cards with Circular + Quick-Add */}
        <SwipeCarousel
          subtitle="GESER UNTUK PILIH CEPAT"
          title="Layanan Populer"
          itemMinWidth={232}
          action={
            <Link to="/member/pesan" style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--brand-primary)' }}>
              Semua
            </Link>
          }
        >
          {services.map((svc, idx) => (
            <AnimatedCard
              key={svc._id}
              delay={Math.min(idx * 0.04, 0.2)}
              hoverable
              className="card-glow"
              style={{
                position: 'relative',
                borderRadius: 22,
                overflow: 'hidden',
                height: 208,
                boxShadow: 'var(--shadow-card)',
                background: '#DDD8CE',
              }}
            >
              <Link to={`/member/pesan?serviceId=${svc._id}`} style={{ display: 'block', width: '100%', height: '100%' }}>
                <img
                  src={`/images/${svc.imageKey || 'service-express-shirt.jpg'}`}
                  alt={svc.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(180deg, rgba(17,24,28,0.06) 24%, rgba(17,24,28,0.86) 100%)',
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <span className="service-eta-chip">{svc.etaHours} Jam</span>
                  <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ color: '#fff', fontWeight: 800, fontSize: 15, lineHeight: 1.2 }}>{svc.name}</div>
                      <div className="tabular" style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>
                        {formatRupiah(svc.price)}/{svc.unit}
                      </div>
                    </div>
                    <motion.div
                      whileHover={{ scale: 1.12, rotate: 90 }}
                      transition={SPRING_SNAPPY}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 999,
                        background: '#fff',
                        color: 'var(--brand-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                      }}
                    >
                      <Plus size={18} strokeWidth={2.6} />
                    </motion.div>
                  </div>
                </div>
              </Link>
            </AnimatedCard>
          ))}
        </SwipeCarousel>

        {/* Grouped iOS Inset List: PROMO, ALAMAT & GARANSI */}
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 10 }}>
            PROMO, ALAMAT & GARANSI
          </div>
          <div className="ios-grouped-list">
            <Link to="/member/poin" className="ios-grouped-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--accent-terracotta-tint)', color: 'var(--accent-terracotta)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Tag size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>Voucher &amp; Promo Aktif</span>
                    <span className="badge badge-terracotta" style={{ fontSize: 10.5 }}>
                      {vouchers.length} Tersedia
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {vouchers[0]
                      ? `${vouchers[0].code} · Sisa ${vouchers[0].remainingQuota ?? Math.max(0, (vouchers[0].quota || 0) - (vouchers[0].usedCount || 0))} · ${formatVoucherExpiry(vouchers[0].expiresAt).label}`
                      : 'Lihat semua voucher aktif, sisa kuota, masa berlaku & tukar poin'}
                  </div>
                </div>
              </div>
              <ChevronRight size={17} color="var(--ink-muted)" />
            </Link>
            <Link to="/member/alamat" className="ios-grouped-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--brand-tint)', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <MapPin size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{defaultAddr ? `${defaultAddr.label} · ${defaultAddr.recipientName}` : 'Tambah Alamat Penjemputan'}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {defaultAddr ? defaultAddr.fullAddress : 'Simpan titik peta rumah atau kos agar pesan lebih cepat'}
                  </div>
                </div>
              </div>
              <ChevronRight size={17} color="var(--ink-muted)" />
            </Link>
            <Link to="/member/komplain" className="ios-grouped-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: '#FFF4E5', color: '#B4690E', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <ShieldAlert size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Komplain & Garansi Cuci Ulang</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Laporkan kendala pakaian & pantau tindak lanjut outlet</div>
                </div>
              </div>
              <ChevronRight size={17} color="var(--ink-muted)" />
            </Link>
          </div>
        </div>

        {/* Recent Orders */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Pesanan Terbaru</h2>
            <Link to="/member/pesanan" style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--brand-primary)' }}>
              Lihat Semua →
            </Link>
          </div>
          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
              {[1, 2, 3].map((i) => (
                <div key={i} className="surface-card-sm" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <SkeletonBlock height={14} width="45%" />
                  <SkeletonBlock height={18} width="82%" />
                  <SkeletonBlock height={22} width="50%" />
                  <SkeletonBlock height={36} width="100%" radius={99} />
                </div>
              ))}
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Belum ada pesanan"
              description="Buat pesanan pertama Anda dan nikmati layanan jemput-antar LaundryKu."
              action={
                <Link to="/member/pesan">
                  <SpringButton className="btn btn-primary btn-sm">
                    <Plus size={15} /> Buat Pesanan Pertama
                  </SpringButton>
                </Link>
              }
            />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
              {orders.slice(0, 4).map((o, idx) => (
                <AnimatedCard
                  key={o._id}
                  delay={idx * 0.04}
                  hoverable
                  className="surface-card-sm card-glow"
                  style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}
                >
                  <Link
                    to={`/member/pesanan/${o._id}`}
                    style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, color: 'inherit', textDecoration: 'none' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--brand-primary)' }}>{o.ticketCode}</span>
                      <OrderStatusBadge status={o.status} />
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 15 }}>
                      {o.items.map((i) => `${i.serviceName} · ${i.qty} ${i.unit}`).join(', ')}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <strong className="tabular" style={{ fontSize: 17 }}>{formatRupiah(o.grandTotal || o.totalAmount)}</strong>
                      <PaymentStatusBadge status={o.paymentStatus} />
                    </div>
                  </Link>
                  <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                    {o.paymentStatus !== 'lunas' && o.status !== 'dibatalkan' ? (
                      <>
                        <Link to={`/member/bayar/${o._id}`} style={{ flex: 1 }}>
                          <SpringButton className="btn btn-primary btn-sm btn-block">
                            <CreditCard size={14} /> Bayar Sekarang
                          </SpringButton>
                        </Link>
                        <Link to={`/member/pesanan/${o._id}`}>
                          <SpringButton className="btn btn-secondary btn-sm">Detail</SpringButton>
                        </Link>
                      </>
                    ) : (
                      <Link to={`/member/pesanan/${o._id}`} style={{ flex: 1 }}>
                        <SpringButton className="btn btn-soft btn-sm btn-block">Lacak Progres</SpringButton>
                      </Link>
                    )}
                  </div>
                </AnimatedCard>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
