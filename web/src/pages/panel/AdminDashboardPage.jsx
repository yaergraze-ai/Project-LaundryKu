import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { Wallet, ShoppingBag, Sparkles, Truck, Plus, CheckCircle2, Banknote } from 'lucide-react';
import {
  PageTransition,
  AnimatedCard,
  OrderStatusBadge,
  PaymentStatusBadge,
  SpringButton,
} from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatRupiah } from '../../lib/format.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

const NEXT_STAGE = {
  menunggu_jemput: { status: 'antrean_cuci', label: 'Terima Outlet' },
  dijemput_kurir: { status: 'antrean_cuci', label: 'Terima Outlet', adminOnly: true },
  antrean_cuci: { status: 'sedang_dicuci', label: 'Mulai Cuci' },
  sedang_dicuci: { status: 'setrika_packing', label: 'Setrika' },
  setrika_packing: { status: 'siap_antar', label: 'Siap Antar' },
  siap_antar: { status: 'selesai', label: 'Selesaikan' },
  diantar_kurir: { status: 'selesai', label: 'Selesaikan', adminOnly: true },
};

/* FigCraft Page 02 macOS Operational Dashboard (100% Fluid Responsive) */
export function AdminDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(() => {
    setLoading(true);
    setError('');
    Promise.all([
      api.get('/api/dashboard/stats').then((r) => setStats(r.data)),
      api.get('/api/services').then((r) => setServices((r.data || []).slice(0, 5))),
    ])
      .catch((err) => setError(err.message || 'Gagal memuat statistik operasional.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleQuickAdvance = async (order, nextStatus) => {
    try {
      const res = await api.put(`/api/orders/${order._id}/status`, { status: nextStatus });
      showToast(res.pesan);
      loadStats();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleQuickCod = async (order) => {
    try {
      const res = await api.put(`/api/orders/${order._id}/pay/confirm`, {});
      showToast(res.pesan);
      loadStats();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <div className="surface-card" style={{ padding: 28 }}>Memuat ringkasan operasional...</div>;
  if (error || !stats) {
    return (
      <div className="surface-card" style={{ padding: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ color: 'var(--status-danger)', fontWeight: 600 }}>{error || 'Data statistik belum tersedia.'}</span>
        <SpringButton className="btn btn-primary btn-sm" onClick={loadStats}>Coba Lagi</SpringButton>
      </div>
    );
  }

  const daily = stats.dailyRevenue || [];
  const maxVal = Math.max(1, ...daily.map((d) => d.omzet));
  const chartData = {
    labels: daily.map((d) => d.label),
    datasets: [
      {
        label: 'Omzet Lunas',
        data: daily.map((d) => d.omzet),
        backgroundColor: daily.map((d) => (d.omzet === maxVal && maxVal > 1 ? '#156156' : '#80BFB3')),
        borderRadius: 99,
        borderSkipped: false,
        maxBarThickness: 20,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: { label: (ctx) => formatRupiah(ctx.parsed.y) },
      },
    },
    scales: {
      x: { grid: { display: false }, border: { display: false } },
      y: { display: false, beginAtZero: true },
    },
  };

  const kpis = [
    {
      label: 'Omzet Lunas Total',
      value: formatRupiah(stats.omzetLunas),
      pill: 'Lunas',
      pillClass: 'badge-teal',
      icon: Wallet,
      iconBg: 'var(--brand-tint)',
      iconColor: 'var(--brand-primary)',
    },
    {
      label: 'Pesanan Aktif',
      value: `${stats.activeOrders} Order`,
      pill: `${stats.inProcess} diproses`,
      pillClass: 'badge-terracotta',
      icon: ShoppingBag,
      iconBg: 'var(--accent-terracotta-tint)',
      iconColor: 'var(--accent-terracotta)',
    },
    {
      label: 'Layanan Aktif',
      value: `${stats.totalServices} Paket`,
      pill: 'Katalog Aktif',
      pillClass: 'badge-teal',
      icon: Sparkles,
      iconBg: 'var(--brand-tint)',
      iconColor: 'var(--brand-primary)',
    },
    {
      label: 'Selesai & Rating',
      value: `${stats.completedOrders} Selesai`,
      pill: `★ ${stats.averageRating} · ${stats.totalMembers} mbr`,
      pillClass: 'badge-info',
      icon: Truck,
      iconBg: 'var(--status-info-bg)',
      iconColor: 'var(--status-info)',
    },
  ];

  const getNextForOrder = (o) => {
    const raw = NEXT_STAGE[o.status];
    if (!raw) return null;
    if (raw.adminOnly && !['admin', 'superadmin'].includes(user?.role)) return null;
    if (o.status === 'siap_antar' && o.deliveryType === 'deliver_courier' && user?.role === 'staf') return null;
    return raw;
  };

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Header with Direct Action Pills (FigCraft Page 02) */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.8vw, 28px)', fontWeight: 800 }}>Ringkasan Operasional</h1>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
              Pantau pesanan masuk, proses cuci, dan pemasukan harian outlet.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Link to="/panel/pesanan?walkin=1">
              <SpringButton className="btn btn-secondary btn-sm">
                <Plus size={14} /> Terima di Outlet
              </SpringButton>
            </Link>
            <Link to="/panel/layanan?create=1">
              <SpringButton className="btn btn-primary btn-sm">
                <Plus size={14} /> Tambah Layanan
              </SpringButton>
            </Link>
          </div>
        </div>

        {/* 4 Apple KPI Cards */}
        <div className="grid-4">
          {kpis.map((k, idx) => {
            const Icon = k.icon;
            return (
              <AnimatedCard key={k.label} delay={idx * 0.04} className="surface-card-sm card-glow" style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 11, background: k.iconBg, color: k.iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={17} />
                  </div>
                  <span className={`badge ${k.pillClass}`}>{k.pill}</span>
                </div>
                <div className="tabular font-display" style={{ fontSize: 'clamp(19px, 2vw, 23px)', fontWeight: 800 }}>
                  {k.value}
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600, marginTop: 2 }}>{k.label}</div>
              </AnimatedCard>
            );
          })}
        </div>

        {/* Asymmetric 2-Column Split (FigCraft Page 02) */}
        <div className="split-dashboard">
          {/* Left: Antrean Pesanan Terbaru (Desktop Table / Auto Stacked iOS Cards <860px) */}
          <div className="surface-card" style={{ padding: 'clamp(16px, 2.2vw, 22px)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Antrean Pesanan Terbaru</h2>
              <span className="badge badge-teal">Terbaru</span>
            </div>

            {/* Desktop Crisp Table */}
            <div className="panel-desktop-table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Resi & Bayar</th>
                    <th>Pelanggan</th>
                    <th>Layanan</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {(stats.recentOrders || []).map((o) => {
                    const next = getNextForOrder(o);
                    return (
                      <tr key={o._id}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 800, fontSize: 13 }}>{o.ticketCode}</div>
                          <div style={{ marginTop: 4 }}><PaymentStatusBadge status={o.paymentStatus} /></div>
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 700, fontSize: 13.5 }}>{o.customerName}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{o.customerPhone}</div>
                        </td>
                        <td style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                          {o.items.map((i) => `${i.serviceName} ${i.qty} ${i.unit}`).join(', ')}
                          <div className="tabular" style={{ fontWeight: 700, color: 'var(--ink-primary)', marginTop: 2 }}>
                            {formatRupiah(o.grandTotal || o.totalAmount)}
                          </div>
                        </td>
                        <td><OrderStatusBadge status={o.status} /></td>
                        <td>
                          {o.paymentStatus !== 'lunas' && o.status !== 'dibatalkan' ? (
                            <SpringButton className="btn btn-terracotta btn-sm" onClick={() => handleQuickCod(o)}>
                              Terima COD
                            </SpringButton>
                          ) : next ? (
                            <SpringButton className="btn btn-primary btn-sm" onClick={() => handleQuickAdvance(o, next.status)}>
                              {next.label}
                            </SpringButton>
                          ) : (
                            <Link to="/panel/pesanan" className="btn btn-secondary btn-sm">Detail</Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile & Narrow Tab Stacked iOS Cards (<860px) */}
            <div className="panel-mobile-cards">
              {(stats.recentOrders || []).map((o) => {
                const next = getNextForOrder(o);
                return (
                  <div key={o._id} className="surface-card-sm" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>{o.ticketCode}</span>
                      <OrderStatusBadge status={o.status} />
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 15 }}>{o.customerName}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                      {o.items.map((i) => `${i.serviceName} · ${i.qty} ${i.unit}`).join(', ')} · <strong className="tabular">{formatRupiah(o.grandTotal || o.totalAmount)}</strong>
                    </div>
                    <div><PaymentStatusBadge status={o.paymentStatus} /></div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      {o.paymentStatus !== 'lunas' && o.status !== 'dibatalkan' && (
                        <SpringButton className="btn btn-terracotta btn-sm" style={{ flex: 1 }} onClick={() => handleQuickCod(o)}>
                          <Banknote size={14} /> Konfirmasi COD
                        </SpringButton>
                      )}
                      {next && (
                        <SpringButton
                          className="btn btn-primary btn-sm"
                          style={{ flex: 1 }}
                          disabled={next.status === 'selesai' && o.paymentStatus !== 'lunas'}
                          title={next.status === 'selesai' && o.paymentStatus !== 'lunas' ? 'Konfirmasi COD dulu' : undefined}
                          onClick={() => handleQuickAdvance(o, next.status)}
                        >
                          <CheckCircle2 size={14} /> {next.label}
                        </SpringButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Omzet 7 Hari Capsule Chart + Katalog Layanan Quick Card (FigCraft Page 02) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Omzet 7 Hari</h2>
                <strong className="tabular" style={{ fontSize: 15, color: 'var(--brand-primary)' }}>
                  {formatRupiah(stats.omzetLunas)}
                </strong>
              </div>
              <div style={{ height: 185 }}>
                <Bar data={chartData} options={chartOptions} />
              </div>
            </div>

            <div className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Katalog Layanan</h2>
                <span className="badge badge-teal">{stats.totalServices} Paket</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {services.map((s) => (
                  <div
                    key={s._id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 0',
                      borderBottom: '1px solid var(--border-hairline)',
                      fontSize: 13.5,
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{s.name}</span>
                    <strong className="tabular" style={{ color: 'var(--brand-primary)', whiteSpace: 'nowrap' }}>
                      {formatRupiah(s.price)}/{s.unit}
                    </strong>
                  </div>
                ))}
              </div>
              <Link to="/panel/layanan" style={{ display: 'block', marginTop: 12 }}>
                <SpringButton className="btn btn-soft btn-sm btn-block">Kelola Semua Layanan →</SpringButton>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
