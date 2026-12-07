import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, CheckCircle2, Banknote, Trash2, Scale } from 'lucide-react';
import {
  PageTransition,
  SegmentedControl,
  SpringButton,
  OrderStatusBadge,
  PaymentStatusBadge,
  BottomSheetModal,
} from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime, formatRupiah } from '../../lib/format.js';

const NEXT_STAGE_MAP = {
  menunggu_jemput: { status: 'antrean_cuci', label: 'Terima di Outlet' },
  antrean_cuci: { status: 'sedang_dicuci', label: 'Mulai Cuci' },
  sedang_dicuci: { status: 'setrika_packing', label: 'Setrika & Packing' },
  setrika_packing: { status: 'siap_antar', label: 'Tandai Siap Antar' },
  siap_antar: { status: 'selesai', label: 'Selesaikan Pesanan' },
};

export function OrdersQueuePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [weightMap, setWeightMap] = useState({});

  const [walkinOpen, setWalkinOpen] = useState(searchParams.get('walkin') === '1');
  const [walkinForm, setWalkinForm] = useState({
    customerName: '',
    customerPhone: '',
    serviceId: '',
    qty: 2,
    notes: '',
  });

  useEffect(() => {
    if (searchParams.get('walkin') === '1') {
      setWalkinOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const loadOrders = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (tab !== 'all') params.set('status', tab);
      if (query.trim()) params.set('q', query.trim());
      const res = await api.get(`/api/orders?${params.toString()}`);
      setOrders(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, query, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    api
      .get('/api/services')
      .then((r) => {
        const list = r.data || [];
        setServices(list);
        if (list[0]) setWalkinForm((f) => ({ ...f, serviceId: f.serviceId || list[0]._id }));
      })
      .catch(() => {});
  }, []);

  const advanceOrder = async (order, nextStatus) => {
    try {
      const payload = { status: nextStatus };
      const w = weightMap[order._id];
      if (w) payload.actualWeightKg = Number(w);
      const res = await api.put(`/api/orders/${order._id}/status`, payload);
      showToast(res.pesan);
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const confirmCod = async (order) => {
    try {
      const res = await api.put(`/api/orders/${order._id}/pay/confirm`, {});
      showToast(res.pesan);
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteOrder = async (order) => {
    if (!window.confirm(`Hapus pesanan ${order.ticketCode}?`)) return;
    try {
      await api.del(`/api/orders/${order._id}`);
      showToast('Pesanan berhasil dihapus.');
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const submitWalkin = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/orders', {
        isWalkIn: true,
        customerName: walkinForm.customerName,
        customerPhone: walkinForm.customerPhone,
        items: [{ serviceId: walkinForm.serviceId, qty: Number(walkinForm.qty) }],
        pickupType: 'dropoff',
        deliveryType: 'self_pickup',
        notes: walkinForm.notes,
      });
      showToast(`Pesanan Walk-in ${res.data.ticketCode} berhasil dicatat!`);
      setWalkinOpen(false);
      setWalkinForm((f) => ({ ...f, customerName: '', customerPhone: '', qty: 2, notes: '' }));
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.8vw, 28px)', fontWeight: 800 }}>Antrean Pesanan</h1>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
              Proses per tahap, catat timbang aktual, terima tamu walk-in & konfirmasi COD.
            </p>
          </div>
          <SpringButton className="btn btn-primary btn-sm" onClick={() => setWalkinOpen(true)}>
            <Plus size={15} /> Walk-in (POS)
          </SpringButton>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
          <SegmentedControl
            layoutId="panel-order-tabs"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'all', label: 'Semua' },
              { value: 'menunggu_jemput', label: 'Jemput' },
              { value: 'antrean_cuci', label: 'Antrean' },
              { value: 'sedang_dicuci', label: 'Dicuci' },
              { value: 'setrika_packing', label: 'Setrika' },
              { value: 'siap_antar', label: 'Siap Antar' },
              { value: 'selesai', label: 'Selesai' },
            ]}
          />
          <div style={{ position: 'relative', width: 'min(100%, 260px)' }}>
            <Search size={15} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
            <input
              id="queue-search"
              name="queueSearch"
              className="field-input"
              style={{ paddingLeft: 36, paddingTop: 9, paddingBottom: 9, borderRadius: 999, background: '#fff' }}
              placeholder="Cari resi / nama / HP..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="surface-card-sm" style={{ padding: 24 }}>Memuat antrean pesanan...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {orders.map((o) => {
              const rawNext = NEXT_STAGE_MAP[o.status];
              const nextAction =
                rawNext &&
                o.status === 'siap_antar' &&
                o.deliveryType === 'deliver_courier' &&
                user?.role === 'staf'
                  ? null
                  : rawNext;

              return (
                <div key={o._id} className="surface-card-sm" style={{ padding: 18 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14 }}>
                    <div style={{ minWidth: 0, flex: '1 1 250px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--ink-muted)' }}>{o.ticketCode}</span>
                        <OrderStatusBadge status={o.status} />
                        <PaymentStatusBadge status={o.paymentStatus} />
                        {o.isWalkIn && <span className="badge badge-neutral">Walk-in</span>}
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 800, marginTop: 6 }}>
                        {o.customerName} <span style={{ fontWeight: 500, fontSize: 13, color: 'var(--ink-muted)' }}>· {o.customerPhone}</span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 3 }}>
                        {o.items.map((i) => `${i.serviceName} × ${i.qty} ${i.unit}`).join(' · ')}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 4 }}>
                        {formatDateTime(o.createdAt)} {o.actualWeightKg ? `· Berat aktual: ${o.actualWeightKg} kg` : ''}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10, marginLeft: 'auto' }}>
                      <div className="tabular font-display" style={{ fontSize: 19, fontWeight: 800, color: 'var(--ink-primary)' }}>
                        {formatRupiah(o.grandTotal || o.totalAmount)}
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end', alignItems: 'center' }}>
                        {o.status === 'antrean_cuci' && (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <Scale size={14} color="var(--ink-muted)" />
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              placeholder="Berat kg"
                              value={weightMap[o._id] || ''}
                              onChange={(e) => setWeightMap({ ...weightMap, [o._id]: e.target.value })}
                              style={{
                                width: 88,
                                padding: '6px 9px',
                                borderRadius: 10,
                                border: '1px solid var(--border-strong)',
                                fontSize: 12.5,
                              }}
                            />
                          </div>
                        )}

                        {o.paymentStatus !== 'lunas' && o.status !== 'dibatalkan' && (
                          <SpringButton className="btn btn-terracotta btn-sm" onClick={() => confirmCod(o)}>
                            <Banknote size={14} /> Konfirmasi COD
                          </SpringButton>
                        )}

                        {nextAction && (
                          <SpringButton className="btn btn-primary btn-sm" onClick={() => advanceOrder(o, nextAction.status)}>
                            <CheckCircle2 size={14} /> {nextAction.label}
                          </SpringButton>
                        )}

                        {user?.role === 'admin' && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            style={{ padding: '7px 9px' }}
                            onClick={() => deleteOrder(o)}
                            aria-label={`Hapus ${o.ticketCode}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Walk-in POS Modal */}
        <BottomSheetModal
          open={walkinOpen}
          onClose={() => setWalkinOpen(false)}
          title="Terima Pesanan Walk-in (POS Kasir)"
          subtitle="Pelanggan datang langsung tanpa perlu akun member."
        >
          <form onSubmit={submitWalkin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Nama Pelanggan Tamu</label>
              <input className="field-input" required value={walkinForm.customerName} onChange={(e) => setWalkinForm({ ...walkinForm, customerName: e.target.value })} placeholder="Bapak Hendra Wijaya" />
            </div>
            <div className="field-group">
              <label className="field-label">Nomor WhatsApp / HP</label>
              <input className="field-input" required value={walkinForm.customerPhone} onChange={(e) => setWalkinForm({ ...walkinForm, customerPhone: e.target.value })} placeholder="0813xxxxxxxx" />
            </div>
            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">Pilih Layanan</label>
                <select className="field-select" value={walkinForm.serviceId} onChange={(e) => setWalkinForm({ ...walkinForm, serviceId: e.target.value })}>
                  {services.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({formatRupiah(s.price)}/{s.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label">Jumlah (kg / pcs)</label>
                <input type="number" step="0.5" min="0.5" required className="field-input" value={walkinForm.qty} onChange={(e) => setWalkinForm({ ...walkinForm, qty: e.target.value })} />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Catatan Outlet (Opsional)</label>
              <input className="field-input" value={walkinForm.notes} onChange={(e) => setWalkinForm({ ...walkinForm, notes: e.target.value })} />
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" style={{ marginTop: 6 }}>
              Simpan Pesanan Walk-in
            </SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}
