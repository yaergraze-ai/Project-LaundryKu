import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Plus, Trash2, Check, User, Shield, ShieldAlert, LogOut, ChevronRight } from 'lucide-react';
import { PageTransition, SpringButton, BottomSheetModal, EmptyState } from '../../components/MotionPrimitives.jsx';
import { MapPicker } from '../../components/MapPicker.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';

export function AddressesPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    label: 'Rumah',
    recipientName: user?.name || '',
    phone: user?.phone || '',
    fullAddress: '',
    district: 'Cirebon',
    notes: '',
    lat: -6.732023,
    lng: 108.552316,
    isDefault: true,
  });

  const addresses = user?.addresses || [];

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/auth/addresses', form);
      await refreshUser();
      setModalOpen(false);
      setForm({ label: 'Kantor', recipientName: user?.name || '', phone: user?.phone || '', fullAddress: '', district: 'Cirebon', notes: '', lat: -6.732023, lng: 108.552316, isDefault: false });
      showToast('Alamat baru berhasil disimpan.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const setDefault = async (addressId) => {
    try {
      await api.put(`/api/auth/addresses/${addressId}`, { isDefault: true });
      await refreshUser();
      showToast('Alamat utama diperbarui.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const removeAddr = async (addressId) => {
    try {
      await api.del(`/api/auth/addresses/${addressId}`);
      await refreshUser();
      showToast('Alamat berhasil dihapus.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <PageTransition>
      <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>Buku Alamat</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              Simpan rumah, kos, atau kantor untuk pemesanan antar-jemput 1 klik.
            </p>
          </div>
          <SpringButton className="btn btn-primary btn-sm" onClick={() => setModalOpen(true)}>
            <Plus size={15} /> Tambah Alamat
          </SpringButton>
        </div>

        {addresses.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="Belum ada alamat tersimpan"
            description="Tambahkan alamat utama Anda agar kurir mudah menjemput cucian."
            action={<SpringButton className="btn btn-primary" onClick={() => setModalOpen(true)}>Tambah Alamat Pertama</SpringButton>}
          />
        ) : (
          <div className="grid-2">
            {addresses.map((a) => (
              <div key={a._id} className="surface-card-sm" style={{ padding: 18, borderColor: a.isDefault ? 'var(--brand-primary)' : undefined, borderWidth: a.isDefault ? 1.8 : 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 15.5 }}>{a.label}</strong>
                  {a.isDefault && <span className="badge badge-teal">UTAMA</span>}
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 6 }}>{a.recipientName} · {a.phone}</div>
                <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginTop: 4 }}>{a.fullAddress}</div>
                {a.lat && a.lng && (
                  <div style={{ fontSize: 11.5, color: 'var(--brand-primary)', fontWeight: 600, marginTop: 4 }}>
                    Pin GPS: {a.lat}, {a.lng}
                  </div>
                )}
                {a.notes && <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 4 }}>Patokan: {a.notes}</div>}
                <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                  {!a.isDefault && (
                    <button type="button" className="btn btn-soft btn-sm" onClick={() => setDefault(a._id)}>
                      <Check size={14} /> Jadikan Utama
                    </button>
                  )}
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => removeAddr(a._id)}>
                    <Trash2 size={14} /> Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <BottomSheetModal open={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Alamat Baru" maxWidth={620}>
          <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <MapPicker
              lat={form.lat}
              lng={form.lng}
              onChange={({ lat, lng, address }) =>
                setForm((prev) => ({
                  ...prev,
                  lat,
                  lng,
                  fullAddress: address || prev.fullAddress,
                }))
              }
            />
            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">Label Alamat</label>
                <input className="field-input" required value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Rumah / Kos / Kantor" />
              </div>
              <div className="field-group">
                <label className="field-label">Kecamatan / Kota</label>
                <input className="field-input" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
              </div>
            </div>
            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">Nama Penerima</label>
                <input className="field-input" required value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} />
              </div>
              <div className="field-group">
                <label className="field-label">Nomor HP</label>
                <input className="field-input" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Alamat Lengkap</label>
              <textarea className="field-textarea" rows={2} required value={form.fullAddress} onChange={(e) => setForm({ ...form, fullAddress: e.target.value })} />
            </div>
            <div className="field-group">
              <label className="field-label">Patokan (Opsional)</label>
              <input className="field-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" style={{ marginTop: 6 }}>Simpan Alamat</SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}

/* FigCraft Page 06: Obsidian Charcoal Membership Pass + Apple Settings Grouped Card */
export function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const initials = (user?.name || 'M').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const points = user?.points || 0;
  const target = points >= 500 ? 1000 : 500;
  const pct = Math.min(100, Math.round((points / target) * 100));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { name, phone };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }
      await api.put('/api/auth/profile', payload);
      await refreshUser();
      setCurrentPassword('');
      setNewPassword('');
      setEditOpen(false);
      showToast('Profil berhasil diperbarui.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition>
      <div style={{ maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h1 style={{ margin: 0, fontSize: 'clamp(26px, 3.2vw, 34px)', fontWeight: 800 }}>Profil</h1>

        {/* Obsidian Charcoal Metallic Pass (FigCraft Page 06) */}
        <div className="wallet-pass wallet-pass-obsidian">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 52, height: 52, borderRadius: 999, background: 'var(--brand-primary)', color: '#fff', fontWeight: 800, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {initials}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 19, fontWeight: 800 }}>{user?.name}</div>
              <div style={{ fontSize: 13, opacity: 0.78 }}>{user?.email} {user?.phone ? `· ${user.phone}` : ''}</div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, gap: 8, flexWrap: 'wrap' }}>
            <span style={{ padding: '4px 11px', borderRadius: 99, background: 'rgba(255,255,255,0.14)', fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
              {(user?.tier || 'Bronze').toUpperCase()} MEMBER
            </span>
            <span className="tabular" style={{ fontSize: 13, fontWeight: 700, opacity: 0.9 }}>
              {points} / {target} Poin ke {points >= 500 ? 'Platinum' : 'Gold'}
            </span>
          </div>

          <div style={{ marginTop: 10, height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: '#78DFCA', borderRadius: 99 }} />
          </div>
          <div style={{ fontSize: 11.5, opacity: 0.72, marginTop: 8 }}>
            +1 poin otomatis setiap Rp1.000 pesanan lunas
          </div>
        </div>

        {/* Apple Settings Grouped List (FigCraft Page 06) */}
        <div className="ios-grouped-list">
          <button type="button" className="ios-grouped-row" onClick={() => setEditOpen(true)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--brand-tint)', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <User size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Edit Profil & Nomor HP</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Ubah nama dan kontak aktif Anda</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--ink-muted)" />
          </button>

          <Link to="/member/alamat" className="ios-grouped-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--brand-tint)', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <MapPin size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Buku Alamat ({user?.addresses?.length || 0})</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Kelola alamat penjemputan & pin peta</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--ink-muted)" />
          </Link>

          <Link to="/member/komplain" className="ios-grouped-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: '#FFF4E5', color: '#B4690E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldAlert size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Komplain & Garansi</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Klaim garansi cuci ulang & pantau tindak lanjut</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--ink-muted)" />
          </Link>

          <button type="button" className="ios-grouped-row" onClick={() => setEditOpen(true)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--bg-tray)', color: 'var(--ink-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Shield size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Keamanan & Kata Sandi</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  Email terverifikasi {user?.hasGoogleLinked ? '· Google aktif' : ''}
                </div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--ink-muted)" />
          </button>

          <button
            type="button"
            className="ios-grouped-row"
            onClick={() => {
              logout();
              navigate('/masuk');
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--status-danger-bg)', color: 'var(--status-danger)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <LogOut size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--status-danger)' }}>Keluar dari Akun</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Akhiri sesi di perangkat ini</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--ink-muted)" />
          </button>
        </div>

        <BottomSheetModal open={editOpen} onClose={() => setEditOpen(false)} title="Pengaturan Profil & Sandi">
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Nama Lengkap</label>
              <input className="field-input" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Nomor WhatsApp / HP</label>
              <input className="field-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0812xxxxxxxx" />
            </div>
            <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: 12, marginTop: 4 }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Ubah Kata Sandi (Opsional)</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input type="password" className="field-input" placeholder="Kata sandi saat ini" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                <input type="password" className="field-input" placeholder="Kata sandi baru (min. 8 karakter)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </div>
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" disabled={saving} style={{ marginTop: 8 }}>
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}
