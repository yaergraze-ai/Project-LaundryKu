import React, { useEffect, useState, useCallback } from 'react';
import { Truck, MapPin, Phone, Banknote, CheckCircle2, RotateCcw, Power, Wallet } from 'lucide-react';
import {
  PageTransition,
  SegmentedControl,
  SpringButton,
  OrderStatusBadge,
  PaymentStatusBadge,
  EmptyState,
  AnimatedCard,
} from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatRupiah } from '../../lib/format.js';

export function CourierTasksPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [codSummary, setCodSummary] = useState(null);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [togglingOnline, setTogglingOnline] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      const [ordRes, codRes] = await Promise.all([
        api.get('/api/orders'),
        api.get('/api/orders/courier/cod-summary').catch(() => ({ data: null })),
      ]);
      setTasks(ordRes.data || []);
      setCodSummary(codRes.data || null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const toggleAvailability = async () => {
    setTogglingOnline(true);
    try {
      const next = !(user?.courierAvailable !== false);
      await api.put('/api/auth/profile', { courierAvailable: next });
      await refreshUser();
      showToast(next ? 'Status kurir aktif menerima tugas.' : 'Status kurir sedang istirahat (offline).');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setTogglingOnline(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const res = await api.put(`/api/orders/${id}/status`, { status });
      showToast(res.pesan);
      loadTasks();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const releaseTask = async (order) => {
    const reason = window.prompt('Masukkan alasan kendala / melepas tugas:', 'Pelanggan belum dapat dihubungi');
    if (reason === null) return;
    try {
      const res = await api.put(`/api/orders/${order._id}/courier-release`, { reason });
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

  const settleAllCod = async () => {
    const unsettledIds = (codSummary?.orders || []).filter((o) => !o.courierCodSettled).map((o) => o._id);
    if (unsettledIds.length === 0) return;
    try {
      const res = await api.put('/api/orders/courier/cod-settle', { orderIds: unsettledIds });
      showToast(res.pesan);
      loadTasks();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const courierTasks = tasks.filter(
    (t) =>
      t.status !== 'dibatalkan' &&
      (t.pickupType === 'pickup_courier' || t.deliveryType === 'deliver_courier' || Boolean(t.courierId))
  );

  const filtered = courierTasks.filter((t) => {
    if (filter === 'pickup') {
      return (t.status === 'menunggu_jemput' && t.pickupType === 'pickup_courier') || t.status === 'dijemput_kurir';
    }
    if (filter === 'deliver') {
      return (t.status === 'siap_antar' && t.deliveryType === 'deliver_courier') || t.status === 'diantar_kurir';
    }
    if (filter === 'done') return t.status === 'selesai';
    return true;
  });

  const isOnline = user?.courierAvailable !== false;
  const isOutletAdmin = ['admin', 'superadmin', 'staf'].includes(user?.role);
  const canDrive = ['kurir', 'admin', 'superadmin'].includes(user?.role);

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Tugas Kurir Antar-Jemput</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              Ambil tugas jemput atau antar, terima pembayaran tunai COD, dan pantau rekap setoran harian.
            </p>
          </div>
          {user?.role === 'kurir' && (
            <SpringButton
              className={`btn btn-sm ${isOnline ? 'btn-primary' : 'btn-secondary'}`}
              disabled={togglingOnline}
              onClick={toggleAvailability}
            >
              <Power size={14} /> {isOnline ? 'Sedang Aktif (Online)' : 'Sedang Istirahat (Offline)'}
            </SpringButton>
          )}
        </div>

        {/* COD Settlement Summary Card */}
        {codSummary && (
          <AnimatedCard className="surface-card-sm" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14, background: 'var(--brand-tint)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 42, height: 42, borderRadius: 13, background: 'var(--brand-primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Wallet size={20} />
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand-primary)' }}>
                  REKAP UANG TUNAI COD ({codSummary.unsettledCount} BELUM DISETOR)
                </div>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 2, fontSize: 13.5 }}>
                  <span>Di Tangan: <strong className="tabular">{formatRupiah(codSummary.unsettledAmount)}</strong></span>
                  <span>Sudah Disetor: <strong className="tabular">{formatRupiah(codSummary.settledAmount)}</strong></span>
                </div>
              </div>
            </div>
            {isOutletAdmin && codSummary.unsettledCount > 0 && (
              <SpringButton className="btn btn-primary btn-sm" onClick={settleAllCod}>
                <CheckCircle2 size={14} /> Catat Setoran Diterima
              </SpringButton>
            )}
          </AnimatedCard>
        )}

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
                  {canDrive && o.status === 'menunggu_jemput' && o.pickupType === 'pickup_courier' && (
                    <SpringButton className="btn btn-primary btn-sm" onClick={() => updateStatus(o._id, 'dijemput_kurir')}>
                      <Truck size={14} /> Ambil & Jemput
                    </SpringButton>
                  )}
                  {canDrive && o.status === 'dijemput_kurir' && (
                    <>
                      <SpringButton className="btn btn-primary btn-sm" onClick={() => updateStatus(o._id, 'antrean_cuci')}>
                        <CheckCircle2 size={14} /> Serahkan ke Outlet
                      </SpringButton>
                      <SpringButton className="btn btn-secondary btn-sm" onClick={() => releaseTask(o)}>
                        <RotateCcw size={14} /> Lepas Tugas
                      </SpringButton>
                    </>
                  )}
                  {canDrive && o.status === 'siap_antar' && o.deliveryType === 'deliver_courier' && (
                    <SpringButton className="btn btn-primary btn-sm" onClick={() => updateStatus(o._id, 'diantar_kurir')}>
                      <Truck size={14} /> Mulai Antar ke Pelanggan
                    </SpringButton>
                  )}
                  {o.status === 'diantar_kurir' && o.paymentStatus !== 'lunas' && (
                    <SpringButton className="btn btn-terracotta btn-sm" onClick={() => confirmCod(o._id)}>
                      <Banknote size={14} /> Terima Tunai COD Lunas
                    </SpringButton>
                  )}
                  {canDrive && o.status === 'diantar_kurir' && (
                    <>
                      <SpringButton
                        className="btn btn-primary btn-sm"
                        disabled={o.paymentStatus !== 'lunas'}
                        onClick={() => updateStatus(o._id, 'selesai')}
                      >
                        <CheckCircle2 size={14} /> Selesai Diantar
                      </SpringButton>
                      <SpringButton className="btn btn-secondary btn-sm" onClick={() => releaseTask(o)}>
                        <RotateCcw size={14} /> Lepas Tugas
                      </SpringButton>
                    </>
                  )}
                  {!canDrive && o.courierName && (
                    <span style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}>
                      Kurir: {o.courierName}
                    </span>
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
