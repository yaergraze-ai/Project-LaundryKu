import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { Wallet, Package, CheckCircle2, Star, Truck, Sparkles, ArrowRight } from 'lucide-react';
import { PageTransition, OrderStatusBadge, PaymentStatusBadge, SpringButton } from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { formatDateTime, formatRupiah } from '../../lib/format.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = () => {
    setLoading(true);
    setError('');
    api
      .get('/api/dashboard/stats')
      .then((r) => setStats(r.data))
      .catch((err) => setError(err.message || 'Gagal memuat statistik operasional.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return <div className="surface-card" style={{ padding: 28 }}>Memuat ringkasan operasional...</div>;
  }
  if (error || !stats) {
    return (
      <div className="surface-card" style={{ padding: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ color: 'var(--status-danger)', fontWeight: 600 }}>{error || 'Data statistik belum tersedia.'}</span>
        <SpringButton className="btn btn-primary btn-sm" onClick={loadStats}>Coba Lagi</SpringButton>
      </div>
    );
  }

  const chartData = {
    labels: (stats.dailyRevenue || []).map((d) => d.label),
    datasets: [
      {
        label: 'Omzet Lunas (Rp)',
        data: (stats.dailyRevenue || []).map((d) => d.omzet),
        backgroundColor: '#156156',
        borderRadius: 10,
        borderSkipped: false,
        maxBarThickness: 38,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => formatRupiah(ctx.parsed.y),
        },
      },
    },
    scales: {
      x: { grid: { display: false } },
      y: {
        border: { display: false },
        grid: { color: 'rgba(20, 23, 21, 0.06)' },
        ticks: {
          callback: (val) => (val >= 1000 ? `${Math.round(val / 1000)}rb` : val),
        },
      },
    },
  };

  const kpis = [
    { label: 'Omzet Lunas', value: formatRupiah(stats.omzetLunas), icon: Wallet, tint: 'var(--brand-tint)', color: 'var(--brand-primary)' },
    { label: 'Pesanan Aktif', value: `${stats.activeOrders} pesanan`, icon: Package, tint: 'var(--status-info-bg)', color: 'var(--status-info)' },
    { label: 'Selesai', value: `${stats.completedOrders} pesanan`, icon: CheckCircle2, tint: 'var(--status-success-bg)', color: 'var(--status-success)' },
    { label: 'Rating & Member', value: `${stats.averageRating}★ · ${stats.totalMembers} mbr`, icon: Star, tint: 'var(--accent-gold-tint)', color: 'var(--accent-gold)' },
  ];

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Ringkasan Operasional</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              Pantau performa omzet, antrean cuci, dan aktivitas outlet LaundryKu secara real-time.
            </p>
          </div>
          <Link to="/panel/pesanan">
            <SpringButton className="btn btn-primary btn-sm">
              Kelola Antrean Pesanan <ArrowRight size={15} />
            </SpringButton>
          </Link>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid-4">
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="surface-card-sm" style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>{k.label}</span>
                  <div style={{ width: 34, height: 34, borderRadius: 11, background: k.tint, color: k.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={17} />
                  </div>
                </div>
                <div className="tabular" style={{ fontSize: 21, fontWeight: 800 }}>{k.value}</div>
              </div>
            );
          })}
        </div>

        {/* Chart + Operational Pipeline */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 18 }}>
          <div className="surface-card" style={{ padding: 22 }}>
            <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>Grafik Omzet 7 Hari Terakhir</div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginBottom: 16 }}>
              Hanya menghitung pesanan dengan status pembayaran Lunas.
            </div>
            <div style={{ height: 220 }}>
              <Bar data={chartData} options={chartOptions} />
            </div>
          </div>

          <div className="surface-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 16 }}>Status Antrean Saat Ini</div>
            {[
              ['Menunggu / Dijemput Kurir', stats.pendingPickup, Truck, 'var(--status-warn)'],
              ['Sedang Dicuci & Setrika', stats.inProcess, Sparkles, 'var(--brand-primary)'],
              ['Siap Antar / Diantar Kurir', stats.readyDelivery, Package, 'var(--accent-terracotta)'],
            ].map(([label, count, Icon, color]) => (
              <div
                key={label}
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Icon size={18} color={color} />
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{label}</span>
                </div>
                <span className="tabular" style={{ fontSize: 20, fontWeight: 800, color }}>{count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="surface-card" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 16 }}>Pesanan Masuk Terbaru</div>
            <Link to="/panel/pesanan" style={{ fontSize: 13, fontWeight: 700, color: 'var(--brand-primary)' }}>
              Semua Pesanan →
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(stats.recentOrders || []).map((o) => (
              <div
                key={o._id}
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong>{o.ticketCode}</strong>
                    <OrderStatusBadge status={o.status} />
                    <PaymentStatusBadge status={o.paymentStatus} />
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4 }}>
                    {o.customerName} · {formatDateTime(o.createdAt)}
                  </div>
                </div>
                <strong className="tabular" style={{ color: 'var(--brand-primary)' }}>
                  {formatRupiah(o.grandTotal || o.totalAmount)}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
