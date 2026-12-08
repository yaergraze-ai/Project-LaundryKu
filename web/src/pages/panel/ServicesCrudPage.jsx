import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Check } from 'lucide-react';
import { PageTransition, SpringButton, BottomSheetModal } from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { CATEGORY_LABELS, formatRupiah } from '../../lib/format.js';

const EMPTY_FORM = {
  code: '',
  name: '',
  category: 'kiloan',
  unit: 'kg',
  price: 10000,
  etaHours: 24,
  description: '',
  isPopular: false,
  isActive: true,
};

/* FigCraft Page 07 Split View: Daftar Layanan CRUD + Inline POS Walk-in Panel */
export function ServicesCrudPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [services, setServices] = useState([]);
  const [modalOpen, setModalOpen] = useState(searchParams.get('create') === '1');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // Inline Walk-in POS state matching FigCraft Page 07
  const [walkin, setWalkin] = useState({ customerName: '', customerPhone: '', serviceId: '', qty: 3, notes: '', paidNow: true });
  const [savingWalkin, setSavingWalkin] = useState(false);

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setEditing(null);
      setForm(EMPTY_FORM);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const editId = searchParams.get('edit');
    if (editId && services.length > 0) {
      const target = services.find((s) => s._id === editId);
      if (target) {
        setEditing(target);
        setForm({
          code: target.code,
          name: target.name,
          category: target.category,
          unit: target.unit,
          price: target.price,
          etaHours: target.etaHours,
          description: target.description || '',
          isPopular: Boolean(target.isPopular),
          isActive: Boolean(target.isActive),
        });
        setModalOpen(true);
      }
      setSearchParams({}, { replace: true });
    }
  }, [services, searchParams, setSearchParams]);

  const loadServices = useCallback(async () => {
    const res = await api.get('/api/services?all=true');
    const list = res.data || [];
    const active = list.filter((s) => s.isActive);
    setServices(list);
    setWalkin((w) => {
      const stillActive = active.some((s) => s._id === w.serviceId);
      return { ...w, serviceId: stillActive ? w.serviceId : active[0]?._id || '' };
    });
  }, []);

  useEffect(() => {
    loadServices().catch((err) => showToast(err.message || 'Gagal memuat daftar layanan.', 'error'));
  }, [loadServices, showToast]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (svc) => {
    setEditing(svc);
    setForm({
      code: svc.code,
      name: svc.name,
      category: svc.category,
      unit: svc.unit,
      price: svc.price,
      etaHours: svc.etaHours,
      description: svc.description || '',
      isPopular: Boolean(svc.isPopular),
      isActive: Boolean(svc.isActive),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/api/services/${editing._id}`, form);
        showToast('Layanan berhasil diperbarui.');
      } else {
        await api.post('/api/services', form);
        showToast('Layanan baru berhasil disimpan.');
      }
      setModalOpen(false);
      loadServices().catch(() => {});
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (svc) => {
    if (!window.confirm(`Hapus layanan "${svc.name}"?`)) return;
    try {
      await api.del(`/api/services/${svc._id}`);
      showToast('Layanan berhasil dihapus.');
      loadServices().catch(() => {});
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const activeServices = services.filter((s) => s.isActive);
  const selectedSvc = activeServices.find((s) => s._id === walkin.serviceId);
  const walkinTotal = Math.round((selectedSvc?.price || 0) * Number(walkin.qty || 0));

  const submitInlineWalkin = async (e) => {
    e.preventDefault();
    setSavingWalkin(true);
    try {
      const res = await api.post('/api/orders', {
        isWalkIn: true,
        customerName: walkin.customerName,
        customerPhone: walkin.customerPhone,
        items: [{ serviceId: walkin.serviceId, qty: Number(walkin.qty) }],
        pickupType: 'dropoff',
        deliveryType: 'self_pickup',
        notes: walkin.notes,
      });
      if (walkin.paidNow && res.data?._id) {
        await api.put(`/api/orders/${res.data._id}/pay/confirm`, { note: 'Lunas tunai saat diterima di kasir.' });
      }
      showToast(`Pesanan kasir ${res.data.ticketCode} berhasil disimpan.`);
      setWalkin((w) => ({ ...w, customerName: '', customerPhone: '', notes: '' }));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingWalkin(false);
    }
  };

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.8vw, 28px)', fontWeight: 800 }}>Layanan & Kasir Outlet</h1>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
              Atur daftar harga layanan dan catat pesanan pelanggan yang datang langsung.
            </p>
          </div>
          <SpringButton className="btn btn-primary btn-sm" onClick={openCreate}>
            <Plus size={15} /> Tambah Layanan
          </SpringButton>
        </div>

        {/* FigCraft Page 07 Asymmetric Split: Left CRUD List / Right Walk-in POS */}
        <div className="split-dashboard">
          {/* Left: Clean CRUD Rows */}
          <div className="surface-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>Daftar Layanan</h2>
              <span className="badge badge-teal">{activeServices.length} Paket Aktif</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {services.map((s) => (
                <div
                  key={s._id}
                  style={{
                    padding: '13px 0',
                    borderBottom: '1px solid var(--border-hairline)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: '1 1 200px' }}>
                    <span className="badge badge-neutral" style={{ fontFamily: 'monospace' }}>{s.code}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14.5 }}>{s.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        {CATEGORY_LABELS[s.category] || s.category} · {s.etaHours} jam {!s.isActive ? '· Nonaktif' : ''}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <strong className="tabular" style={{ fontSize: 15, color: 'var(--brand-primary)' }}>
                      {formatRupiah(s.price)}/{s.unit}
                    </strong>
                    <button type="button" className="btn btn-secondary btn-sm" style={{ padding: 7 }} onClick={() => openEdit(s)} aria-label={`Ubah ${s.name}`}>
                      <Pencil size={14} />
                    </button>
                    {(user?.role === 'admin' || user?.role === 'superadmin') && (
                      <button type="button" className="btn btn-danger btn-sm" style={{ padding: 7 }} onClick={() => handleDelete(s)} aria-label={`Hapus ${s.name}`}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Dedicated POS KASIR OUTLET · WALK-IN Card (FigCraft Page 07) */}
          <form
            onSubmit={submitInlineWalkin}
            className="surface-card"
            style={{
              padding: 22,
              border: '1.8px solid var(--brand-primary)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div>
              <span className="badge badge-teal" style={{ marginBottom: 8 }}>KASIR OUTLET</span>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Terima Cucian Langsung</h2>
              <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--ink-muted)' }}>
                Untuk pelanggan yang mengantar cucian langsung ke konter.
              </p>
            </div>

            <div className="field-group">
              <label className="field-label">Nama Pelanggan Tamu</label>
              <input className="field-input" required placeholder="Bapak Hendra Wijaya" value={walkin.customerName} onChange={(e) => setWalkin({ ...walkin, customerName: e.target.value })} />
            </div>
            <div className="field-group">
              <label className="field-label">Nomor WhatsApp / HP</label>
              <input className="field-input" required placeholder="0813xxxxxxxx" value={walkin.customerPhone} onChange={(e) => setWalkin({ ...walkin, customerPhone: e.target.value })} />
            </div>
            <div className="grid-2" style={{ gap: 10 }}>
              <div className="field-group">
                <label className="field-label">Layanan</label>
                <select className="field-select" required value={walkin.serviceId} onChange={(e) => setWalkin({ ...walkin, serviceId: e.target.value })}>
                  {activeServices.length === 0 ? (
                    <option value="">Belum ada layanan aktif</option>
                  ) : (
                    activeServices.map((s) => (
                      <option key={s._id} value={s._id}>{s.name}</option>
                    ))
                  )}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label">Berat / Qty</label>
                <input type="number" step="0.5" min="0.5" required className="field-input" value={walkin.qty} onChange={(e) => setWalkin({ ...walkin, qty: e.target.value })} />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Catatan Outlet</label>
              <input className="field-input" placeholder="Pisahkan kemeja putih, pewangi lavender" value={walkin.notes} onChange={(e) => setWalkin({ ...walkin, notes: e.target.value })} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, padding: 4, borderRadius: 99, background: 'var(--bg-tray)' }}>
              <button
                type="button"
                onClick={() => setWalkin({ ...walkin, paidNow: true })}
                style={{
                  border: 'none',
                  borderRadius: 99,
                  padding: '8px 10px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: walkin.paidNow ? '#fff' : 'transparent',
                  boxShadow: walkin.paidNow ? 'var(--shadow-pill)' : 'none',
                }}
              >
                Lunas Tunai
              </button>
              <button
                type="button"
                onClick={() => setWalkin({ ...walkin, paidNow: false })}
                style={{
                  border: 'none',
                  borderRadius: 99,
                  padding: '8px 10px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: !walkin.paidNow ? '#fff' : 'transparent',
                  boxShadow: !walkin.paidNow ? 'var(--shadow-pill)' : 'none',
                }}
              >
                Bayar Saat Ambil
              </button>
            </div>

            <div style={{ padding: 14, borderRadius: 14, background: 'var(--bg-subtle)' }}>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                Status Awal: <strong>Antrean Cuci (Drop-off)</strong> · Ongkir Rp0
              </div>
              <div className="tabular font-display" style={{ fontSize: 21, fontWeight: 800, color: 'var(--brand-primary)', marginTop: 4 }}>
                Total: {formatRupiah(walkinTotal)}
              </div>
            </div>

            <SpringButton type="submit" className="btn btn-primary btn-block" disabled={savingWalkin || !walkin.serviceId}>
              <Check size={16} /> {savingWalkin ? 'Menyimpan...' : 'Simpan Pesanan Kasir'}
            </SpringButton>
          </form>
        </div>

        <BottomSheetModal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Ubah Layanan' : 'Tambah Layanan Baru'}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">Kode Layanan</label>
                <input className="field-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="Otomatis jika kosong" />
              </div>
              <div className="field-group">
                <label className="field-label">Kategori</label>
                <select className="field-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="kiloan">Kiloan</option>
                  <option value="express">Express</option>
                  <option value="satuan">Satuan</option>
                  <option value="bedcover">Bedcover & Rumah</option>
                  <option value="sepatu_tas">Sepatu & Tas</option>
                </select>
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Nama Layanan</label>
              <input className="field-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="grid-3">
              <div className="field-group">
                <label className="field-label">Harga (Rp)</label>
                <input type="number" min="0" required className="field-input" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
              </div>
              <div className="field-group">
                <label className="field-label">Satuan</label>
                <select className="field-select" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                  <option value="kg">kg</option>
                  <option value="pcs">pcs</option>
                  <option value="pasang">pasang</option>
                </select>
              </div>
              <div className="field-group">
                <label className="field-label">Estimasi (Jam)</label>
                <input type="number" min="1" required className="field-input" value={form.etaHours} onChange={(e) => setForm({ ...form, etaHours: Number(e.target.value) })} />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Deskripsi</label>
              <textarea className="field-textarea" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: 18 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600 }}>
                <input type="checkbox" checked={form.isPopular} onChange={(e) => setForm({ ...form, isPopular: e.target.checked })} /> Favorit
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600 }}>
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Aktif
              </label>
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" style={{ marginTop: 6 }}>
              {editing ? 'Simpan Perubahan' : 'Tambahkan Layanan'}
            </SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}
