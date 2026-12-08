import React, { useEffect, useState, useCallback } from 'react';
import {
  Boxes,
  Plus,
  Minus,
  Trash2,
  AlertTriangle,
  Wallet,
  Download,
  Printer,
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  PageTransition,
  AnimatedCard,
  SpringButton,
  SegmentedControl,
  BottomSheetModal,
  EmptyState,
} from '../../components/MotionPrimitives.jsx';
import { api, getStoredToken } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime, formatRupiah } from '../../lib/format.js';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const INV_CATEGORIES = [
  { value: 'deterjen', label: 'Deterjen' },
  { value: 'pewangi', label: 'Pewangi & Parfum' },
  { value: 'plastik', label: 'Plastik & Hanger' },
  { value: 'lainnya', label: 'Lainnya' },
];

const EXP_CATEGORIES = [
  { value: 'operasional', label: 'Operasional' },
  { value: 'listrik_air', label: 'Listrik & Air' },
  { value: 'bahan_baku', label: 'Bahan Baku' },
  { value: 'gaji', label: 'Gaji & Komisi' },
  { value: 'perawatan', label: 'Perawatan Mesin' },
];
const EXP_CATEGORY_MAP = Object.fromEntries(EXP_CATEGORIES.map((c) => [c.value, c.label]));
const INV_CATEGORY_MAP = Object.fromEntries(INV_CATEGORIES.map((c) => [c.value, c.label]));

/* ==========================================================================
   1. STOK BAHAN BAKU / INVENTORY PAGE (/panel/stok)
   ========================================================================== */
export function InventoryPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [lowCount, setLowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'deterjen',
    stock: 10,
    minStock: 5,
    unit: 'liter',
    costPerUnit: 18000,
  });

  const load = useCallback(async () => {
    try {
      const res = await api.get('/api/inventory');
      setItems(res.data || []);
      setLowCount(res.lowStockCount || 0);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const adjustStock = async (item, delta) => {
    try {
      const res = await api.put(`/api/inventory/${item._id}`, { delta });
      showToast(`${item.name}: ${res.data.stock} ${res.data.unit}`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/inventory', form);
      showToast('Bahan baku berhasil ditambahkan.');
      setOpen(false);
      setForm({ name: '', category: 'deterjen', stock: 10, minStock: 5, unit: 'liter', costPerUnit: 18000 });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Hapus ${item.name} dari stok?`)) return;
    try {
      await api.del(`/api/inventory/${item._id}`);
      showToast('Item stok dihapus.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.8vw, 28px)', fontWeight: 800 }}>Stok Bahan Baku Outlet</h1>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
              Pantau deterjen, parfum, plastik & hanger dengan peringatan stok menipis otomatis.
            </p>
          </div>
          <SpringButton className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
            <Plus size={15} /> Tambah Bahan Baku
          </SpringButton>
        </div>

        <div className="grid-2">
          <AnimatedCard className="surface-card-sm card-glow" style={{ padding: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Total Jenis Bahan</div>
              <div className="tabular font-display" style={{ fontSize: 28, fontWeight: 800, marginTop: 4 }}>{items.length}</div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: 'var(--brand-tint)', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Boxes size={22} />
            </div>
          </AnimatedCard>
          <AnimatedCard className="surface-card-sm card-glow" style={{ padding: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderColor: lowCount > 0 ? 'var(--accent-terracotta)' : undefined }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Stok Menipis (Perlu Restock)</div>
              <div className="tabular font-display" style={{ fontSize: 28, fontWeight: 800, marginTop: 4, color: lowCount > 0 ? 'var(--accent-terracotta)' : 'var(--brand-primary)' }}>
                {lowCount}
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: lowCount > 0 ? 'var(--accent-terracotta-tint)' : 'var(--brand-tint)', color: lowCount > 0 ? 'var(--accent-terracotta)' : 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertTriangle size={22} />
            </div>
          </AnimatedCard>
        </div>

        {loading ? (
          <div className="surface-card-sm" style={{ padding: 24 }}>Memuat data stok...</div>
        ) : items.length === 0 ? (
          <EmptyState icon={Boxes} title="Belum ada bahan baku" description="Tambahkan deterjen, parfum, atau kemasan outlet." />
        ) : (
          <div className="grid-3">
            {items.map((item, idx) => {
              const isLow = item.stock <= item.minStock;
              return (
                <AnimatedCard
                  key={item._id}
                  delay={Math.min(idx * 0.04, 0.2)}
                  className="surface-card-sm card-glow"
                  style={{
                    padding: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    borderColor: isLow ? 'var(--accent-terracotta)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="badge badge-neutral">{INV_CATEGORY_MAP[item.category] || item.category}</span>
                    {isLow ? (
                      <span className="badge badge-terracotta">Stok Menipis</span>
                    ) : (
                      <span className="badge badge-teal">Aman</span>
                    )}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{item.name}</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span className="tabular font-display" style={{ fontSize: 28, fontWeight: 800, color: isLow ? 'var(--accent-terracotta)' : 'var(--brand-primary)' }}>
                      {item.stock}
                    </span>
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink-secondary)' }}>{item.unit}</span>
                    <span style={{ fontSize: 12, color: 'var(--ink-muted)', marginLeft: 'auto' }}>Min: {item.minStock}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    Harga satuan: <strong className="tabular">{formatRupiah(item.costPerUnit)}</strong>/{item.unit}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    <SpringButton className="btn btn-secondary btn-sm" aria-label={`Kurangi 1 ${item.name}`} onClick={() => adjustStock(item, -1)}>
                      <Minus size={13} /> 1
                    </SpringButton>
                    <SpringButton className="btn btn-soft btn-sm" aria-label={`Tambah 1 ${item.name}`} onClick={() => adjustStock(item, 1)}>
                      <Plus size={13} /> 1
                    </SpringButton>
                    <SpringButton className="btn btn-primary btn-sm" aria-label={`Tambah 5 ${item.name}`} onClick={() => adjustStock(item, 5)}>
                      <Plus size={13} /> 5
                    </SpringButton>
                    {(user?.role === 'admin' || user?.role === 'superadmin') && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        style={{ marginLeft: 'auto', padding: '6px 9px' }}
                        onClick={() => handleDelete(item)}
                        aria-label={`Hapus ${item.name}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </AnimatedCard>
              );
            })}
          </div>
        )}

        <BottomSheetModal open={open} onClose={() => setOpen(false)} title="Tambah Bahan Baku Outlet">
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Nama Bahan</label>
              <input className="field-input" required placeholder="Misal: Deterjen Cair Premium" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">Kategori</label>
                <select className="field-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {INV_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label">Satuan</label>
                <input className="field-input" required value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="liter / kg / pack" />
              </div>
            </div>
            <div className="grid-3">
              <div className="field-group">
                <label className="field-label">Stok Awal</label>
                <input type="number" step="0.5" min="0" required className="field-input" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
              </div>
              <div className="field-group">
                <label className="field-label">Batas Minim</label>
                <input type="number" step="0.5" min="0" required className="field-input" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })} />
              </div>
              <div className="field-group">
                <label className="field-label">Harga/Satuan</label>
                <input type="number" min="0" required className="field-input" value={form.costPerUnit} onChange={(e) => setForm({ ...form, costPerUnit: Number(e.target.value) })} />
              </div>
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" style={{ marginTop: 6 }}>Simpan Bahan Baku</SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}

/* ==========================================================================
   2. KEUANGAN, PENGELUARAN & LAPORAN LABA BERSIH (/panel/keuangan)
   ========================================================================== */
export function FinanceReportPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({ omzetLunas: 0, cashOmzet: 0, digitalOmzet: 0, totalExpenses: 0, netProfit: 0 });
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'operasional', amount: 50000, note: '' });

  const load = useCallback(async () => {
    try {
      const res = await api.get('/api/expenses');
      setExpenses(res.data || []);
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/expenses', form);
      showToast('Pengeluaran operasional berhasil dicatat.');
      setOpen(false);
      setForm({ title: '', category: 'operasional', amount: 50000, note: '' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (exp) => {
    if (!window.confirm(`Hapus catatan "${exp.title}"?`)) return;
    try {
      await api.del(`/api/expenses/${exp._id}`);
      showToast('Pengeluaran dihapus.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  /* Authenticated Blob Download so Authorization Bearer header is included */
  const handleDownloadCsv = async () => {
    setDownloading(true);
    try {
      const token = getStoredToken();
      const res = await fetch(`${API_BASE}/api/expenses/report.csv`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        window.dispatchEvent(new CustomEvent('laundryku:unauthorized'));
        throw new Error('Sesi masuk telah berakhir. Silakan masuk kembali.');
      }
      if (!res.ok) throw new Error('Gagal mengunduh laporan CSV.');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const wibDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
      a.download = `laporan-laundryku-${wibDate}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast('Laporan transaksi CSV berhasil diunduh!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.8vw, 28px)', fontWeight: 800 }}>Keuangan & Laba Bersih</h1>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
              Rekap omzet digital Midtrans vs tunai COD, pengeluaran outlet, serta ekspor CSV & cetak PDF.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <SpringButton className="btn btn-secondary btn-sm" disabled={downloading} onClick={handleDownloadCsv}>
              <Download size={14} /> {downloading ? 'Mengunduh...' : 'Unduh CSV'}
            </SpringButton>
            <SpringButton className="btn btn-secondary btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Cetak PDF
            </SpringButton>
            <SpringButton className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
              <Plus size={15} /> Catat Pengeluaran
            </SpringButton>
          </div>
        </div>

        {/* Metallic Forest Teal Net Profit Hero Card */}
        <AnimatedCard className="wallet-pass wallet-pass-qris">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.84 }}>
                LABA BERSIH OUTLET (OMZET LUNAS − PENGELUARAN)
              </div>
              <div className="tabular font-display" style={{ fontSize: 'clamp(28px, 4vw, 38px)', fontWeight: 800, marginTop: 6 }}>
                {formatRupiah(summary.netProfit)}
              </div>
              <div style={{ fontSize: 13, opacity: 0.86, marginTop: 4 }}>
                Dihitung otomatis dari seluruh pesanan lunas dan catatan pengeluaran outlet
              </div>
            </div>
            <div style={{ width: 54, height: 54, borderRadius: 18, background: 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={28} />
            </div>
          </div>
        </AnimatedCard>

        {/* 4 Financial Breakdown Cards */}
        <div className="grid-4">
          <AnimatedCard className="surface-card-sm card-glow" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
              <TrendingUp size={14} color="var(--brand-primary)" /> Omzet Lunas
            </div>
            <div className="tabular font-display" style={{ fontSize: 20, fontWeight: 800, marginTop: 6 }}>{formatRupiah(summary.omzetLunas)}</div>
          </AnimatedCard>
          <AnimatedCard className="surface-card-sm card-glow" style={{ padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>Digital (Midtrans)</div>
            <div className="tabular font-display" style={{ fontSize: 20, fontWeight: 800, marginTop: 6, color: '#0D5CC2' }}>{formatRupiah(summary.digitalOmzet)}</div>
          </AnimatedCard>
          <AnimatedCard className="surface-card-sm card-glow" style={{ padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>Tunai / COD</div>
            <div className="tabular font-display" style={{ fontSize: 20, fontWeight: 800, marginTop: 6, color: 'var(--brand-primary)' }}>{formatRupiah(summary.cashOmzet)}</div>
          </AnimatedCard>
          <AnimatedCard className="surface-card-sm card-glow" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
              <TrendingDown size={14} color="var(--accent-terracotta)" /> Pengeluaran
            </div>
            <div className="tabular font-display" style={{ fontSize: 20, fontWeight: 800, marginTop: 6, color: 'var(--accent-terracotta)' }}>{formatRupiah(summary.totalExpenses)}</div>
          </AnimatedCard>
        </div>

        {/* Expense Ledger */}
        <div className="surface-card" style={{ padding: 20 }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 800 }}>Buku Pengeluaran Operasional</h2>
          {loading ? (
            <div style={{ padding: 16, color: 'var(--ink-muted)' }}>Memuat data keuangan...</div>
          ) : expenses.length === 0 ? (
            <EmptyState icon={Wallet} title="Belum ada catatan pengeluaran" description="Catat biaya listrik, air, deterjen, atau perawatan mesin." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {expenses.map((exp) => (
                <div
                  key={exp._id}
                  className="surface-card-sm"
                  style={{ padding: 14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 14.5 }}>{exp.title}</strong>
                      <span className="badge badge-neutral">{EXP_CATEGORY_MAP[exp.category] || exp.category.replace('_', ' ')}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 3 }}>
                      {formatDateTime(exp.date || exp.createdAt)} · Dicatat oleh {exp.actorName || 'Staf'}
                      {exp.note ? ` · ${exp.note}` : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <strong className="tabular" style={{ fontSize: 15.5, color: 'var(--accent-terracotta)' }}>
                      -{formatRupiah(exp.amount)}
                    </strong>
                    {(user?.role === 'admin' || user?.role === 'superadmin') && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm no-print"
                        style={{ padding: '6px 9px' }}
                        onClick={() => handleDelete(exp)}
                        aria-label={`Hapus ${exp.title}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <BottomSheetModal open={open} onClose={() => setOpen(false)} title="Catat Pengeluaran Operasional">
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Keterangan Pengeluaran</label>
              <input className="field-input" required placeholder="Misal: Token Listrik Outlet / Beli Deterjen 20L" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">Kategori</label>
                <select className="field-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {EXP_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label">Nominal (Rp)</label>
                <input type="number" min="1000" required className="field-input" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Catatan Tambahan (Opsional)</label>
              <input className="field-input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="No. kwitansi atau pemasok" />
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" style={{ marginTop: 6 }}>Simpan Pengeluaran</SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}

/* ==========================================================================
   3. KOMPLAIN & GARANSI PELANGGAN PANEL (/panel/komplain)
   ========================================================================== */
export function ComplaintsPanelPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [status, setStatus] = useState('selesai');
  const [resolution, setResolution] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});

  const sendReply = async (complaintId) => {
    const body = String(replyDrafts[complaintId] || '').trim();
    if (!body) return;
    try {
      await api.post(`/api/complaints/${complaintId}/reply`, { body });
      setReplyDrafts((prev) => ({ ...prev, [complaintId]: '' }));
      showToast('Balasan terkirim ke pelanggan.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const load = useCallback(async () => {
    try {
      const res = await api.get('/api/complaints');
      setItems(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openResolve = (c) => {
    setActive(c);
    setStatus(c.status === 'terbuka' ? 'selesai' : c.status);
    setResolution(c.resolution || 'Pakaian telah kami cuci ulang gratis & dikirim kembali.');
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!active) return;
    try {
      await api.put(`/api/complaints/${active._id}/resolve`, { status, resolution });
      showToast('Tindak lanjut komplain disimpan & pelanggan dinotifikasi.');
      setActive(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filtered = items.filter((i) => filter === 'all' || i.status === filter);

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.8vw, 28px)', fontWeight: 800 }}>Komplain & Garansi Pelanggan</h1>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
              Tindak lanjuti klaim garansi cuci ulang — notifikasi otomatis terkirim ke aplikasi Member.
            </p>
          </div>
          <SegmentedControl
            layoutId="panel-complaint-filter"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'Semua' },
              { value: 'terbuka', label: 'Terbuka' },
              { value: 'diproses', label: 'Diproses' },
              { value: 'selesai', label: 'Selesai' },
            ]}
          />
        </div>

        {loading ? (
          <div className="surface-card-sm" style={{ padding: 24 }}>Memuat tiket komplain...</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={ShieldAlert} title="Tidak ada tiket komplain" description="Seluruh pesanan berjalan lancar tanpa komplain terbuka." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filtered.map((c) => (
              <AnimatedCard key={c._id} className="surface-card-sm card-glow" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className={`badge ${c.status === 'selesai' ? 'badge-success' : c.status === 'diproses' ? 'badge-warn' : 'badge-terracotta'}`}>
                      {c.status === 'selesai' ? 'Selesai' : c.status === 'diproses' ? 'Diproses' : 'Terbuka'}
                    </span>
                    <strong style={{ fontSize: 14 }}>{c.customerName}</strong>
                    {c.ticketCode && <span style={{ fontSize: 12.5, color: 'var(--ink-muted)', fontWeight: 700 }}>· {c.ticketCode}</span>}
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} /> {formatDateTime(c.createdAt)}
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: 15.5 }}>{c.subject}</div>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)' }}>{c.description}</p>
                {c.resolution && (
                  <div style={{ padding: '10px 14px', borderRadius: 13, background: 'var(--brand-tint)', fontSize: 13 }}>
                    <strong style={{ color: 'var(--brand-primary)' }}>Solusi ({c.resolvedBy}):</strong> {c.resolution}
                  </div>
                )}
                {(c.replies || []).length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 6, borderTop: '1px solid var(--border-hairline)' }}>
                    {c.replies.map((r, rIdx) => (
                      <div key={r._id || rIdx} style={{ padding: '8px 12px', borderRadius: 12, background: r.senderRole === 'member' ? 'var(--bg-subtle)' : 'var(--brand-tint)', fontSize: 13 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: r.senderRole === 'member' ? 'var(--ink-secondary)' : 'var(--brand-primary)' }}>
                          {r.senderName} · {formatDateTime(r.at)}
                        </div>
                        <div>{r.body}</div>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                  <input
                    className="field-input"
                    style={{ flex: '1 1 200px', padding: '7px 11px', fontSize: 13 }}
                    placeholder="Balas langsung ke pelanggan..."
                    value={replyDrafts[c._id] || ''}
                    onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [c._id]: e.target.value }))}
                  />
                  <SpringButton className="btn btn-soft btn-sm" onClick={() => sendReply(c._id)}>
                    Kirim Balasan
                  </SpringButton>
                  <SpringButton className="btn btn-primary btn-sm" onClick={() => openResolve(c)}>
                    <CheckCircle2 size={14} /> {c.status === 'selesai' ? 'Ubah Solusi' : 'Tindak Lanjuti / Selesaikan'}
                  </SpringButton>
                </div>
              </AnimatedCard>
            ))}
          </div>
        )}

        <BottomSheetModal
          open={Boolean(active)}
          onClose={() => setActive(null)}
          title="Tindak Lanjut Komplain"
          subtitle={active ? `${active.customerName} · ${active.ticketCode || 'Umum'}` : ''}
        >
          <form onSubmit={handleResolve} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Status Penanganan</label>
              <select className="field-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="diproses">Sedang Diproses</option>
                <option value="selesai">Selesai Ditangani</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Solusi / Catatan untuk Pelanggan</label>
              <textarea
                className="field-textarea"
                rows={3}
                required
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
              />
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block">Simpan & Kirim Notifikasi</SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}
