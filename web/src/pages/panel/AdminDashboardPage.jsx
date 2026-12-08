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
import { Wallet, ShoppingBag, Sparkles, Truck, Plus, CheckCircle2, Banknote, ChevronRight } from 'lucide-react';
import {
  PageTransition,
  AnimatedCard,
  OrderStatusBadge,
  PaymentStatusBadge,
  SpringButton,
  DashboardSkeleton,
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

  if (loading) return <DashboardSkeleton cards={4} />;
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

  const isAdmin = ['admin', 'superadmin'].includes(user?.role);

  const kpis = [
    {
      label: 'Omzet Lunas Total',
      value: formatRupiah(stats.omzetLunas),
      to: '/panel/keuangan',
      pills: [{ label: 'Keuangan', className: 'badge-teal', to: '/panel/keuangan' }],
      icon: Wallet,
      iconBg: 'var(--brand-tint)',
      iconColor: 'var(--brand-primary)',
    },
    {
      label: 'Pesanan Aktif',
      value: `${stats.activeOrders} Order`,
      to: '/panel/pesanan',
      pills: [{ label: `${stats.inProcess} diproses`, className: 'badge-terracotta', to: '/panel/pesanan?view=kanban' }],
      icon: ShoppingBag,
      iconBg: 'var(--accent-terracotta-tint)',
      iconColor: 'var(--accent-terracotta)',
    },
    {
      label: 'Layanan Aktif',
      value: `${stats.totalServices} Paket`,
      to: '/panel/layanan',
      pills: [{ label: 'Katalog Aktif', className: 'badge-teal', to: '/panel/layanan' }],
      icon: Sparkles,
      iconBg: 'var(--brand-tint)',
      iconColor: 'var(--brand-primary)',
    },
    {
      label: 'Selesai & Rating',
      value: `${stats.completedOrders} Selesai`,
      to: '/panel/pesanan?status=selesai',
      pills: [
        { label: `★ ${stats.averageRating}`, className: 'badge-info', to: '/panel/ulasan' },
        { label: `${stats.totalMembers} mbr`, className: 'badge-neutral', to: isAdmin ? '/panel/pengguna' : null },
      ],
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

        {/* 4 Interactive Apple KPI Cards — Every card & pill links to its module */}
        <div className="grid-4">
          {kpis.map((k, idx) => {
            const Icon = k.icon;
            return (
              <AnimatedCard key={k.label} delay={idx * 0.04} className="surface-card-sm card-glow dashboard-kpi-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
                  <div style={{ width: 34, height: 34, borderRadius: 11, background: k.iconBg, color: k.iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={17} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                    {k.pills.map((p) =>
                      p.to ? (
                        <Link key={p.label} to={p.to} className={`badge ${p.className} dashboard-pill-link`}>
                          {p.label}
                        </Link>
                      ) : (
                        <span key={p.label} className={`badge ${p.className}`}>{p.label}</span>
                      )
                    )}
                  </div>
                </div>
                <Link to={k.to} className="kpi-stretched-link">
                  <div className="tabular font-display" style={{ fontSize: 'clamp(19px, 2vw, 23px)', fontWeight: 800 }}>
                    {k.value}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600, marginTop: 2 }}>
                    <span>{k.label}</span>
                    <ChevronRight size={14} className="dashboard-kpi-arrow" />
                  </div>
                </Link>
              </AnimatedCard>
            );
          })}
        </div>

        {/* Asymmetric 2-Column Split (FigCraft Page 02) */}
        <div className="split-dashboard">
          {/* Left: Antrean Pesanan Terbaru (Desktop Table / Auto Stacked iOS Cards <860px) */}
          <div className="surface-card" style={{ padding: 'clamp(16px, 2.2vw, 22px)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Antrean Pesanan Terbaru</h2>
              <Link to="/panel/pesanan" className="dashboard-action-link">
                Lihat Semua <ChevronRight size={14} />
              </Link>
            </div>

            {/* Interactive Stage Quick-Jump Strip */}
            <div className="dashboard-stage-strip">
              <Link to="/panel/pesanan?status=menunggu_jemput" className="dashboard-stage-chip">
                Jemput <strong className="tabular">{stats.pendingPickup || 0}</strong>
              </Link>
              <Link to="/panel/pesanan?view=kanban" className="dashboard-stage-chip">
                Proses Cuci <strong className="tabular">{stats.inProcess || 0}</strong>
              </Link>
              <Link to="/panel/kurir" className="dashboard-stage-chip">
                Kurir &amp; Antar <strong className="tabular">{stats.readyDelivery || 0}</strong>
              </Link>
              <Link to="/panel/chat" className="dashboard-stage-chip">
                Chat Pelanggan
              </Link>
              <Link to="/panel/komplain" className="dashboard-stage-chip">
                Komplain
              </Link>
            </div>

            {/* Desktop Crisp Table */}
            <div className="panel-desktop-table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Resi &amp; Bayar</th>
                    <th>Pelanggan</th>
                    <th>Layanan</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {(stats.recentOrders || []).map((o) => {
                    const next = getNextForOrder(o);
                    const orderLink = `/panel/pesanan?q=${encodeURIComponent(o.ticketCode)}`;
                    return (
                      <tr key={o._id}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <Link to={orderLink} className="dashboard-ticket-link" style={{ fontWeight: 800, fontSize: 13 }}>
                            {o.ticketCode}
                          </Link>
                          <div style={{ marginTop: 4 }}><PaymentStatusBadge status={o.paymentStatus} /></div>
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <Link to={orderLink} className="dashboard-ticket-link" style={{ fontWeight: 700, fontSize: 13.5 }}>
                            {o.customerName}
                          </Link>
                          <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{o.customerPhone}</div>
                        </td>
                        <td style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                          {o.items.map((i) => `${i.serviceName} ${i.qty} ${i.unit}`).join(', ')}
                          <div className="tabular" style={{ fontWeight: 700, color: 'var(--ink-primary)', marginTop: 2 }}>
                            {formatRupiah(o.grandTotal || o.totalAmount)}
                          </div>
                        </td>
                        <td>
                          <Link to={`/panel/pesanan?status=${encodeURIComponent(o.status)}`} title="Filter antrean dengan status ini">
                            <OrderStatusBadge status={o.status} />
                          </Link>
                        </td>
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
                            <Link to={orderLink} className="btn btn-secondary btn-sm">Detail</Link>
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
                const orderLink = `/panel/pesanan?q=${encodeURIComponent(o.ticketCode)}`;
                const hasCodAction = o.paymentStatus !== 'lunas' && o.status !== 'dibatalkan';
                return (
                  <div key={o._id} className="surface-card-sm" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <Link to={orderLink} className="dashboard-ticket-link" style={{ fontSize: 12, fontWeight: 800, color: 'var(--brand-primary)' }}>
                        {o.ticketCode}
                      </Link>
                      <OrderStatusBadge status={o.status} />
                    </div>
                    <Link to={orderLink} className="dashboard-ticket-link" style={{ fontWeight: 800, fontSize: 15 }}>
                      {o.customerName}
                    </Link>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                      {o.items.map((i) => `${i.serviceName} · ${i.qty} ${i.unit}`).join(', ')} · <strong className="tabular">{formatRupiah(o.grandTotal || o.totalAmount)}</strong>
                    </div>
                    <div><PaymentStatusBadge status={o.paymentStatus} /></div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      {hasCodAction && (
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
                      {!hasCodAction && !next && (
                        <Link to={orderLink} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                          Lihat Detail
                        </Link>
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Link to="/panel/keuangan" className="dashboard-ticket-link">
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Omzet 7 Hari</h2>
                </Link>
                <Link to="/panel/keuangan" className="dashboard-action-link tabular" title="Buka Laporan Keuangan Lengkap">
                  {formatRupiah(stats.omzetLunas)} <ChevronRight size={14} />
                </Link>
              </div>
              <div style={{ height: 185 }}>
                <Bar data={chartData} options={chartOptions} />
              </div>
            </div>

            <div className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <Link to="/panel/layanan" className="dashboard-ticket-link">
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Katalog Layanan</h2>
                </Link>
                <Link to="/panel/layanan" className="badge badge-teal dashboard-pill-link">
                  {stats.totalServices} Paket
                </Link>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {services.map((s) => (
                  <Link
                    key={s._id}
                    to={`/panel/layanan?edit=${s._id}`}
                    className="dashboard-service-row"
                    title={`Kelola paket ${s.name}`}
                  >
                    <span style={{ fontWeight: 600 }}>{s.name}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                      <strong className="tabular" style={{ color: 'var(--brand-primary)' }}>
                        {formatRupiah(s.price)}/{s.unit}
                      </strong>
                      <ChevronRight size={14} color="var(--ink-muted)" />
                    </span>
                  </Link>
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
