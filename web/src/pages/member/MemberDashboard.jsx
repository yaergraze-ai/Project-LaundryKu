import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Package,
  Award,
  ArrowRight,
  CreditCard,
  Clock,
  MessageCircle,
  MapPin,
  Sparkles,
} from 'lucide-react';
import {
  PageTransition,
  SpringButton,
  OrderStatusBadge,
  PaymentStatusBadge,
  EmptyState,
} from '../../components/MotionPrimitives.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../lib/api.js';
import { formatDateTime, formatRupiah } from '../../lib/format.js';

export function MemberDashboard() {
  const { user, refreshUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    refreshUser();
    Promise.all([
      api.get('/api/orders').then((r) => setOrders(r.data || [])),
      api.get('/api/vouchers').then((r) => setVouchers((r.data || []).slice(0, 3))),
    ])
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [refreshUser]);

  const activeOrders = orders.filter((o) => !['selesai', 'dibatalkan'].includes(o.status));
  const featured = activeOrders[0] || null;
  const points = user?.points || 0;
  const nextGoal = points >= 500 ? 1000 : points >= 100 ? 500 : 100;
  const progressPct = Math.min(100, Math.round((points / nextGoal) * 100));

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        {/* Greeting + Loyalty Card */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: 18,
          }}
        >
          <div className="surface-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
            <div>
              <span className="badge badge-teal" style={{ marginBottom: 10 }}>
                <Sparkles size={12} /> Member {user?.tier || 'Bronze'}
              </span>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em' }}>
                Halo, {user?.name?.split(' ')[0]}!
              </h1>
              <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--ink-secondary)' }}>
                Siap cuci bersih hari ini? Pesan jemput kurir dari rumah dalam 1 menit.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <Link to="/member/pesan">
                <SpringButton className="btn btn-primary">
                  <Plus size={17} /> Pesan Laundry Baru
                </SpringButton>
              </Link>
              <Link to="/member/alamat">
                <SpringButton className="btn btn-secondary">
                  <MapPin size={16} /> Alamat ({user?.addresses?.length || 0})
                </SpringButton>
              </Link>
            </div>
          </div>

          {/* Apple Wallet Loyalty Pass */}
          <div className="wallet-pass wallet-pass-qris" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', opacity: 0.84, textTransform: 'uppercase' }}>
                LaundryKu Rewards
              </span>
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: 99,
                  background: 'rgba(255,255,255,0.18)',
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Award size={13} /> Tier {user?.tier || 'Bronze'}
              </span>
            </div>
            <div>
              <div className="tabular" style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.1 }}>
                {points.toLocaleString('id-ID')} <span style={{ fontSize: 15, fontWeight: 600, opacity: 0.85 }}>Poin</span>
              </div>
              <div style={{ fontSize: 12.5, opacity: 0.82, marginTop: 4 }}>
                +1 poin setiap transaksi lunas Rp 1.000
              </div>
            </div>
            <div>
              <div style={{ height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
                <div style={{ width: `${progressPct}%`, height: '100%', background: '#8CF0DA', borderRadius: 99 }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, opacity: 0.82, marginTop: 6 }}>
                <span>{activeOrders.length} pesanan aktif</span>
                <span>Target berikutnya: {nextGoal} poin</span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Activity Banner for Active Order */}
        {featured && (
          <div
            className="surface-card"
            style={{
              padding: 20,
              borderLeft: '4px solid var(--brand-primary)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand-primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Pesanan Aktif Terkini
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}>{featured.ticketCode}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                <OrderStatusBadge status={featured.status} />
                <PaymentStatusBadge status={featured.paymentStatus} />
                <span className="badge badge-neutral tabular">{formatRupiah(featured.grandTotal || featured.totalAmount)}</span>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {featured.paymentStatus !== 'lunas' && (
                <Link to={`/member/bayar/${featured._id}`}>
                  <SpringButton className="btn btn-terracotta btn-sm">
                    <CreditCard size={15} /> Bayar Sekarang
                  </SpringButton>
                </Link>
              )}
              <Link to={`/member/pesanan/${featured._id}`}>
                <SpringButton className="btn btn-secondary btn-sm">
                  Detail & Lacak <ArrowRight size={14} />
                </SpringButton>
              </Link>
            </div>
          </div>
        )}

        {/* Active Vouchers Strip */}
        {vouchers.length > 0 && (
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Promo & Voucher Tersedia</div>
            <div className="grid-3">
              {vouchers.map((v) => (
                <div key={v._id} className="surface-card-sm" style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--brand-primary)' }}>{v.code}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>{v.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                      Min. {formatRupiah(v.minOrder)}
                    </div>
                  </div>
                  <Link to={`/member/pesan?voucher=${encodeURIComponent(v.code)}`}>
                    <SpringButton className="btn btn-soft btn-sm">Pakai</SpringButton>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Orders */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Pesanan Terbaru</h2>
            <Link to="/member/pesanan" style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--brand-primary)' }}>
              Lihat Semua →
            </Link>
          </div>

          {loading ? (
            <div className="surface-card-sm" style={{ padding: 24, opacity: 0.6 }}>Memuat pesanan...</div>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Belum ada pesanan"
              description="Buat pesanan pertama Anda dan biarkan kurir kami menjemput cucian ke rumah."
              action={
                <Link to="/member/pesan">
                  <SpringButton className="btn btn-primary">Buat Pesanan Pertama</SpringButton>
                </Link>
              }
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {orders.slice(0, 5).map((o) => (
                <Link
                  key={o._id}
                  to={`/member/pesanan/${o._id}`}
                  className="surface-card-sm"
                  style={{
                    padding: 16,
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 15 }}>{o.ticketCode}</strong>
                      <OrderStatusBadge status={o.status} />
                      <PaymentStatusBadge status={o.paymentStatus} />
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4 }}>
                      {o.items.map((i) => `${i.serviceName} (${i.qty} ${i.unit})`).join(', ')}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={12} /> {formatDateTime(o.createdAt)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="tabular" style={{ fontSize: 16, fontWeight: 800, color: 'var(--brand-primary)' }}>
                      {formatRupiah(o.grandTotal || o.totalAmount)}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Lihat Detail →</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
