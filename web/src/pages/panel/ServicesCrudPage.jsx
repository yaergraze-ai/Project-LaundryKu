import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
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

export function ServicesCrudPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [services, setServices] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadServices = useCallback(async () => {
    const res = await api.get('/api/services?all=true');
    setServices(res.data || []);
  }, []);

  useEffect(() => {
    loadServices().catch(() => {});
  }, [loadServices]);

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
        showToast('Layanan baru berhasil ditambahkan & tersinkron ke Android!');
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

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Katalog Layanan (CRUD)</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              Setiap perubahan di sini otomatis sinkron secara real-time dengan halaman publik dan Aplikasi Android.
            </p>
          </div>
          <SpringButton className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Tambah Layanan
          </SpringButton>
        </div>

        <div className="grid-3">
          {services.map((s) => (
            <div key={s._id} className="surface-card-sm" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="badge badge-neutral">{s.code} · {CATEGORY_LABELS[s.category] || s.category}</span>
                <span className={`badge ${s.isActive ? 'badge-success' : 'badge-danger'}`}>
                  {s.isActive ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>
              <div style={{ fontSize: 17, fontWeight: 800 }}>{s.name}</div>
              <div className="tabular" style={{ fontSize: 18, fontWeight: 800, color: 'var(--brand-primary)' }}>
                {formatRupiah(s.price)} <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink-muted)' }}>/ {s.unit} · {s.etaHours} jam</span>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-secondary)', flex: 1 }}>{s.description}</p>
              <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border-hairline)' }}>
                <SpringButton className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => openEdit(s)}>
                  <Pencil size={14} /> Ubah
                </SpringButton>
                {user?.role === 'admin' && (
                  <SpringButton className="btn btn-danger btn-sm" onClick={() => handleDelete(s)}>
                    <Trash2 size={14} />
                  </SpringButton>
                )}
              </div>
            </div>
          ))}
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
                <input type="checkbox" checked={form.isPopular} onChange={(e) => setForm({ ...form, isPopular: e.target.checked })} /> Tandai Favorit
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
