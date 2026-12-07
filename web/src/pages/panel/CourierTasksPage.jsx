import React, { useEffect, useState, useCallback } from 'react';
import { Truck, MapPin, Phone, Banknote, CheckCircle2 } from 'lucide-react';
import {
  PageTransition,
  SegmentedControl,
  SpringButton,
  OrderStatusBadge,
  PaymentStatusBadge,
  EmptyState,
} from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatRupiah } from '../../lib/format.js';

export function CourierTasksPage() {
  const { showToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadTasks = useCallback(async () => {
    try {
      const res = await api.get('/api/orders');
      setTasks(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const updateStatus = async (id, status) => {
    try {
      const res = await api.put(`/api/orders/${id}/status`, { status });
      showToast(res.pesan);
      loadTasks();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const confirmCod = async (id) => {
    try {
      const res = await api.put(`/api/orders/${id}/pay/confirm`, {});
      showToast(res.pesan);
      loadTasks();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filtered = tasks.filter((t) => {
    if (filter === 'pickup') return ['menunggu_jemput', 'dijemput_kurir'].includes(t.status);
    if (filter === 'deliver') return ['siap_antar', 'diantar_kurir'].includes(t.status);
    if (filter === 'done') return t.status === 'selesai';
    return t.status !== 'dibatalkan';
  });

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Tugas Kurir Antar-Jemput</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
            Klaim tugas penjemputan atau pengantaran, terima pembayaran tunai/COD, lalu selesaikan pengiriman.
          </p>
        </div>

        <SegmentedControl
          layoutId="courier-tabs"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'Semua Tugas' },
            { value: 'pickup', label: 'Penjemputan' },
            { value: 'deliver', label: 'Pengantaran' },
            { value: 'done', label: 'Selesai' },
          ]}
        />

        {loading ? (
          <div className="surface-card-sm" style={{ padding: 24 }}>Memuat tugas kurir...</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Truck} title="Belum ada tugas kurir" description="Tugas jemput atau antar baru akan muncul otomatis di sini." />
        ) : (
          <div className="grid-2">
            {filtered.map((o) => (
              <div key={o._id} className="surface-card-sm" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <strong style={{ fontSize: 16 }}>{o.ticketCode}</strong>
                    <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                      <OrderStatusBadge status={o.status} />
                      <PaymentStatusBadge status={o.paymentStatus} />
                    </div>
                  </div>
                  <strong className="tabular" style={{ color: 'var(--brand-primary)', fontSize: 16 }}>
                    {formatRupiah(o.grandTotal || o.totalAmount)}
                  </strong>
                </div>

                <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>{o.customerName}</div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                    <MapPin size={15} style={{ flexShrink: 0, marginTop: 2 }} color="var(--brand-primary)" />
                    <span>
                      {['siap_antar', 'diantar_kurir'].includes(o.status)
                        ? o.deliveryAddress || o.pickupAddress || 'Outlet LaundryKu'
                        : o.pickupAddress || o.deliveryAddress || 'Outlet LaundryKu'}
                    </span>
                  </div>
                  <a href={`tel:${o.customerPhone}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--brand-primary)', fontWeight: 600 }}>
                    <Phone size={14} /> {o.customerPhone}
                  </a>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 8, borderTop: '1px solid var(--border-hairline)' }}>
                  {o.status === 'menunggu_jemput' && (
                    <SpringButton className="btn btn-primary btn-sm" onClick={() => updateStatus(o._id, 'dijemput_kurir')}>
                      <Truck size={14} /> Klaim & Jemput
                    </SpringButton>
                  )}
                  {o.status === 'dijemput_kurir' && (
                    <SpringButton className="btn btn-primary btn-sm" onClick={() => updateStatus(o._id, 'antrean_cuci')}>
                      <CheckCircle2 size={14} /> Serahkan ke Outlet
                    </SpringButton>
                  )}
                  {o.status === 'siap_antar' && (
                    <SpringButton className="btn btn-primary btn-sm" onClick={() => updateStatus(o._id, 'diantar_kurir')}>
                      <Truck size={14} /> Mulai Antar ke Pelanggan
                    </SpringButton>
                  )}
                  {o.status === 'diantar_kurir' && o.paymentStatus !== 'lunas' && (
                    <SpringButton className="btn btn-terracotta btn-sm" onClick={() => confirmCod(o._id)}>
                      <Banknote size={14} /> Terima Tunai COD Lunas
                    </SpringButton>
                  )}
                  {o.status === 'diantar_kurir' && (
                    <SpringButton
                      className="btn btn-primary btn-sm"
                      disabled={o.paymentStatus !== 'lunas'}
                      onClick={() => updateStatus(o._id, 'selesai')}
                    >
                      <CheckCircle2 size={14} /> Selesai Diantar
                    </SpringButton>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
