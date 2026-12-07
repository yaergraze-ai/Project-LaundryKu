import React, { useState } from 'react';
import { Search, Package, CheckCircle2, Clock } from 'lucide-react';
import { PageTransition, SpringButton, OrderStatusBadge, PaymentStatusBadge } from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { formatDateTime, formatRupiah } from '../../lib/format.js';

export function TrackOrderPage() {
  const [ticket, setTicket] = useState('LDR-261207-4821');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!ticket.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/api/orders/track/${encodeURIComponent(ticket.trim().toUpperCase())}`);
      setOrder(res.data);
    } catch (err) {
      setOrder(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition>
      <div className="container-narrow" style={{ paddingTop: 40, paddingBottom: 48 }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <span className="badge badge-teal" style={{ marginBottom: 10 }}>Pelacakan Real-Time</span>
          <h1 className="font-display" style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 600 }}>
            Lacak Status Cucian Anda
          </h1>
          <p style={{ margin: '8px auto 0', maxWidth: 480, color: 'var(--ink-secondary)' }}>
            Masukkan nomor resi LaundryKu (contoh: <code>LDR-261207-4821</code>) untuk memantau progres secara langsung tanpa perlu login.
          </p>
        </div>

        <form onSubmit={handleTrack} className="surface-card" style={{ padding: 18, display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
          <input
            type="text"
            className="field-input"
            style={{ flex: '1 1 220px', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}
            placeholder="Masukkan nomor resi (LDR-...)"
            value={ticket}
            onChange={(e) => setTicket(e.target.value)}
          />
          <SpringButton type="submit" className="btn btn-primary" disabled={loading}>
            <Search size={16} />
            {loading ? 'Mencari...' : 'Lacak Pesanan'}
          </SpringButton>
        </form>

        {error && (
          <div className="surface-card-sm" style={{ padding: 18, background: 'var(--status-danger-bg)', color: 'var(--status-danger)', fontWeight: 600 }}>
            {error}
          </div>
        )}

        {order && (
          <div className="surface-card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, paddingBottom: 18, borderBottom: '1px solid var(--border-hairline)' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>NOMOR RESI</div>
                <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>{order.ticketCode}</div>
                <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginTop: 4 }}>
                  {order.customerName} · {order.customerPhoneMasked}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <OrderStatusBadge status={order.status} />
                <PaymentStatusBadge status={order.paymentStatus} />
              </div>
            </div>

            <div style={{ marginTop: 20 }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Rincian Layanan</div>
              {order.items.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-hairline)', fontSize: 14 }}>
                  <span>
                    {item.serviceName} <span style={{ color: 'var(--ink-muted)' }}>× {item.qty} {item.unit}</span>
                  </span>
                  <strong className="tabular">{formatRupiah(item.subtotal)}</strong>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12, fontSize: 16, fontWeight: 800 }}>
                <span>Total Tagihan</span>
                <span className="tabular" style={{ color: 'var(--brand-primary)' }}>{formatRupiah(order.grandTotal || order.totalAmount)}</span>
              </div>
            </div>

            <div style={{ marginTop: 26 }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={16} color="var(--brand-primary)" /> Riwayat Status
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {(order.statusHistory || []).slice().reverse().map((h, i) => (
                  <div key={i} style={{ display: 'flex', gap: 12 }}>
                    <CheckCircle2
                      size={18}
                      color={i === 0 ? 'var(--brand-primary)' : 'var(--ink-muted)'}
                      style={{ flexShrink: 0, marginTop: 2 }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{h.label}</div>
                      {h.note && <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>{h.note}</div>}
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                        {formatDateTime(h.at)} · {h.actorName}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
