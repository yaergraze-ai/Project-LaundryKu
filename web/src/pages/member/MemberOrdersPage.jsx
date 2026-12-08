import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Search, CreditCard } from 'lucide-react';
import {
  PageTransition,
  SegmentedControl,
  OrderStatusBadge,
  PaymentStatusBadge,
  SpringButton,
  EmptyState,
} from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime, formatRupiah } from '../../lib/format.js';

export function MemberOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/orders')
      .then((r) => setOrders(r.data || []))
      .catch((err) => showToast(err.message || 'Gagal memuat daftar pesanan.', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const filtered = orders.filter((o) => {
    if (tab === 'aktif' && ['selesai', 'dibatalkan'].includes(o.status)) return false;
    if (tab === 'selesai' && o.status !== 'selesai') return false;
    if (tab === 'batal' && o.status !== 'dibatalkan') return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        o.ticketCode.toLowerCase().includes(q) ||
        o.items.some((i) => i.serviceName.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Pesanan Saya</h1>
          <Link to="/member/pesan">
            <SpringButton className="btn btn-primary btn-sm">+ Pesan Baru</SpringButton>
          </Link>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'center' }}>
          <SegmentedControl
            layoutId="member-order-tabs"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'all', label: `Semua (${orders.length})` },
              { value: 'aktif', label: 'Aktif' },
              { value: 'selesai', label: 'Selesai' },
              { value: 'batal', label: 'Dibatalkan' },
            ]}
          />
          <div style={{ position: 'relative', width: 'min(100%, 260px)' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
            <input
              className="field-input"
              style={{ paddingLeft: 34, paddingTop: 9, paddingBottom: 9 }}
              placeholder="Cari resi atau layanan..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="surface-card-sm" style={{ padding: 24 }}>Memuat pesanan...</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Belum ada pesanan di tab ini"
            description="Riwayat pesanan laundry Anda akan tampil lengkap di sini beserta status terbarunya."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filtered.map((o) => (
              <div key={o._id} className="surface-card-sm" style={{ padding: 18 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: 16 }}>{o.ticketCode}</strong>
                      <OrderStatusBadge status={o.status} />
                      <PaymentStatusBadge status={o.paymentStatus} />
                    </div>
                    <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginTop: 6 }}>
                      {o.items.map((i) => `${i.serviceName} × ${i.qty} ${i.unit}`).join(' · ')}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 4 }}>
                      {formatDateTime(o.createdAt)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="tabular" style={{ fontSize: 18, fontWeight: 800, color: 'var(--brand-primary)' }}>
                      {formatRupiah(o.grandTotal || o.totalAmount)}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 10, justifyContent: 'flex-end' }}>
                      {o.paymentStatus !== 'lunas' && o.status !== 'dibatalkan' && (
                        <Link to={`/member/bayar/${o._id}`}>
                          <SpringButton className="btn btn-terracotta btn-sm">
                            <CreditCard size={14} /> Bayar
                          </SpringButton>
                        </Link>
                      )}
                      <Link to={`/member/pesanan/${o._id}`}>
                        <SpringButton className="btn btn-secondary btn-sm">Detail</SpringButton>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
