import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Plus, Trash2, Send, Star, MessageCircle, Pencil, KeyRound, ShieldOff, Search, ArrowLeft, CheckCheck } from 'lucide-react';
import { PageTransition, SpringButton, BottomSheetModal, EmptyState, SkeletonBlock } from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime, formatRupiah, formatShortDate } from '../../lib/format.js';

function defaultVoucherExpiry() {
  const d = new Date(Date.now() + 90 * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d);
}

const EMPTY_VOUCHER_FORM = () => ({
  code: '',
  title: '',
  discountType: 'percent',
  discountValue: 15,
  minOrder: 25000,
  maxDiscount: 20000,
  quota: 100,
  expiresAt: defaultVoucherExpiry(),
});

export function VouchersPage() {
  const { showToast } = useToast();
  const [vouchers, setVouchers] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_VOUCHER_FORM);

  const load = useCallback(() => {
    api
      .get('/api/vouchers?all=true')
      .then((r) => setVouchers(r.data || []))
      .catch((err) => showToast(err.message || 'Gagal memuat daftar voucher.', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/vouchers', form);
      showToast('Voucher baru berhasil dibuat.');
      setOpen(false);
      setForm(EMPTY_VOUCHER_FORM());
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleVoucherActive = async (v) => {
    try {
      await api.put(`/api/vouchers/${v._id}`, { isActive: !v.isActive });
      showToast(`Voucher ${v.code} ${!v.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus voucher ini?')) return;
    try {
      await api.del(`/api/vouchers/${id}`);
      showToast('Voucher dihapus.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Manajemen Voucher Promo</h1>
          <SpringButton className="btn btn-primary" onClick={() => setOpen(true)}>
            <Plus size={16} /> Buat Voucher
          </SpringButton>
        </div>

        <div className="grid-3">
          {vouchers.map((v) => {
            const expired = v.expiresAt && new Date(v.expiresAt) < new Date();
            return (
              <div key={v._id} className="surface-card-sm" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 6, opacity: v.isActive && !expired ? 1 : 0.72 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 18, color: 'var(--brand-primary)' }}>{v.code}</strong>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span className={`badge ${expired ? 'badge-danger' : v.isActive ? 'badge-success' : 'badge-neutral'}`}>
                      {expired ? 'Kedaluwarsa' : v.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                    <span className="badge badge-teal">{v.usedCount}/{v.quota}</span>
                  </div>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>{v.title}</div>
                <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                  Diskon: {v.discountType === 'percent' ? `${v.discountValue}% (maks ${formatRupiah(v.maxDiscount)})` : formatRupiah(v.discountValue)}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  Min. order {formatRupiah(v.minOrder)} {v.expiresAt ? `· s.d. ${formatShortDate(v.expiresAt)}` : ''}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleVoucherActive(v)}>
                    {v.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(v._id)}>
                    <Trash2 size={14} /> Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <BottomSheetModal open={open} onClose={() => setOpen(false)} title="Buat Voucher Promo Baru">
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">Kode Voucher</label>
                <input className="field-input" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="PROMO15" />
              </div>
              <div className="field-group">
                <label className="field-label">Tipe Diskon</label>
                <select className="field-select" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
                  <option value="percent">Persen (%)</option>
                  <option value="fixed">Nominal Tetap (Rp)</option>
                </select>
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Judul Promo</label>
              <input className="field-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Diskon Akhir Pekan 15%" />
            </div>
            <div className="grid-3">
              <div className="field-group">
                <label className="field-label">Nilai Diskon</label>
                <input type="number" min="1" required className="field-input" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })} />
              </div>
              <div className="field-group">
                <label className="field-label">Min. Transaksi</label>
                <input type="number" min="0" required className="field-input" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: Number(e.target.value) })} />
              </div>
              <div className="field-group">
                <label className="field-label">Maks. Potongan</label>
                <input type="number" min="0" required className="field-input" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: Number(e.target.value) })} />
              </div>
            </div>
            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">Kuota Penggunaan</label>
                <input type="number" min="1" required className="field-input" value={form.quota} onChange={(e) => setForm({ ...form, quota: Number(e.target.value) })} />
              </div>
              <div className="field-group">
                <label className="field-label">Berlaku Sampai</label>
                <input type="date" required className="field-input" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
              </div>
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" style={{ marginTop: 6 }}>Simpan Voucher</SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'staf' });
  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', role: 'staf', points: 0, password: '', resetTwoFactor: false });
  const [savingEdit, setSavingEdit] = useState(false);
  const isSuperadmin = currentUser?.role === 'superadmin';

  const canManage = (target) => isSuperadmin || !['admin', 'superadmin'].includes(target.role);

  const load = useCallback(() => {
    api
      .get('/api/users')
      .then((r) => setUsers(r.data || []))
      .catch((err) => showToast(err.message || 'Gagal memuat data pengguna.', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const createUser = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/users', form);
      showToast('Akun petugas/pengguna berhasil ditambahkan.');
      setOpen(false);
      setForm({ name: '', email: '', phone: '', password: '', role: 'staf' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openEditModal = (u) => {
    setEditUser(u);
    setEditForm({
      name: u.name || '',
      email: u.email || '',
      phone: u.phone || '',
      role: u.role || 'member',
      points: Number(u.points || 0),
      password: '',
      resetTwoFactor: false,
    });
  };

  const saveEditUser = async (e) => {
    e.preventDefault();
    if (!editUser) return;
    setSavingEdit(true);
    try {
      const payload = {
        name: editForm.name.trim(),
        email: editForm.email.trim().toLowerCase(),
        phone: editForm.phone.trim(),
        role: editForm.role,
      };
      if (isSuperadmin) {
        payload.points = Number(editForm.points || 0);
        if (editForm.resetTwoFactor) payload.resetTwoFactor = true;
      }
      if (editForm.password.trim()) {
        payload.password = editForm.password.trim();
      }
      const res = await api.put(`/api/users/${editUser._id}`, payload);
      showToast(res.pesan || `Akun ${editUser.name} diperbarui.`);
      setEditUser(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const deleteUser = async (u) => {
    if (!window.confirm(`Hapus permanen akun ${u.name} (${u.email})? Tindakan ini tidak bisa dibatalkan.`)) return;
    try {
      const res = await api.del(`/api/users/${u._id}`);
      showToast(res.pesan || 'Akun berhasil dihapus.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleActive = async (u) => {
    try {
      await api.put(`/api/users/${u._id}`, { isActive: !u.isActive });
      showToast(`Status ${u.name} diperbarui.`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const unlockAccount = async (u) => {
    try {
      const res = await api.put(`/api/users/${u._id}/unlock`, {});
      showToast(res.pesan);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        String(u.name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.phone || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Pengguna & Tim Operasional</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--ink-secondary)' }}>
              {isSuperadmin
                ? 'Hak istimewa Superadmin: kelola seluruh akun, ubah peran, reset sandi atau 2FA yang lupa, buka kunci, dan hapus akun.'
                : 'Kelola akun Member, Kurir, dan Staf Outlet. Akun Admin & Superadmin dilindungi khusus untuk Superadmin.'}
            </p>
          </div>
          <SpringButton className="btn btn-primary" onClick={() => setOpen(true)}>
            <Plus size={16} /> Tambah Akun
          </SpringButton>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {[
              ['all', 'Semua'],
              ['superadmin', 'Superadmin'],
              ['admin', 'Admin'],
              ['staf', 'Staf'],
              ['kurir', 'Kurir'],
              ['member', 'Member'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setRoleFilter(val)}
                className={`btn btn-sm ${roleFilter === val ? 'btn-primary' : 'btn-soft'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
            <input
              className="field-input"
              style={{ paddingLeft: 36, paddingTop: 9, paddingBottom: 9 }}
              placeholder="Cari nama, email, atau HP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="grid-2">
          {filteredUsers.map((u) => {
            const manageable = canManage(u);
            const isSelf = u._id === currentUser?._id;
            return (
              <div key={u._id} className="surface-card-sm" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong>{u.name}</strong>
                      <span className="badge badge-teal">{u.role}</span>
                      <span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>{u.isActive ? 'Aktif' : 'Nonaktif'}</span>
                      {u.isLocked && <span className="badge badge-warn">Terkunci</span>}
                      {u.twoFactor?.enabled && <span className="badge badge-info">2FA</span>}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4, wordBreak: 'break-word' }}>{u.email}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{u.phone || '-'} · {u.points || 0} poin</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 6, borderTop: '1px solid var(--border-hairline)' }}>
                  {manageable && (
                    <button type="button" className="btn btn-soft btn-sm" onClick={() => openEditModal(u)}>
                      <Pencil size={13} /> Edit / Reset Sandi
                    </button>
                  )}
                  {u.isLocked && manageable && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => unlockAccount(u)}>
                      Buka Kunci
                    </button>
                  )}
                  {!isSelf && manageable && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleActive(u)}>
                      {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  )}
                  {!isSelf && manageable && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--status-danger)' }}
                      onClick={() => deleteUser(u)}
                    >
                      <Trash2 size={13} /> Hapus
                    </button>
                  )}
                  {!manageable && (
                    <span style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                      Dilindungi khusus Superadmin
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <BottomSheetModal open={open} onClose={() => setOpen(false)} title="Tambah Akun Baru">
          <form onSubmit={createUser} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Nama Lengkap</label>
              <input className="field-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">Email</label>
                <input type="email" className="field-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="field-group">
                <label className="field-label">Peran</label>
                <select className="field-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="staf">Staf Outlet</option>
                  <option value="kurir">Kurir</option>
                  <option value="member">Member</option>
                  {isSuperadmin && <option value="admin">Admin Outlet</option>}
                  {isSuperadmin && <option value="superadmin">Superadmin</option>}
                </select>
              </div>
            </div>
            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">No. HP</label>
                <input className="field-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="field-group">
                <label className="field-label">Kata Sandi</label>
                <input type="password" required minLength={8} className="field-input" placeholder="Min. 8 (A-Z, a-z, 0-9)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" style={{ marginTop: 6 }}>Buat Akun</SpringButton>
          </form>
        </BottomSheetModal>

        <BottomSheetModal
          open={Boolean(editUser)}
          onClose={() => setEditUser(null)}
          title={editUser ? `Edit Akun · ${editUser.name}` : 'Edit Akun'}
          subtitle="Ubah data akun, peran, atau isi Kata Sandi Baru jika pengguna lupa sandi."
        >
          {editUser && (
            <form onSubmit={saveEditUser} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field-group">
                <label className="field-label">Nama Lengkap</label>
                <input className="field-input" required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="grid-2">
                <div className="field-group">
                  <label className="field-label">Email</label>
                  <input type="email" className="field-input" required value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
                </div>
                <div className="field-group">
                  <label className="field-label">No. HP</label>
                  <input className="field-input" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                </div>
              </div>
              <div className="grid-2">
                <div className="field-group">
                  <label className="field-label">Peran</label>
                  <select
                    className="field-select"
                    value={editForm.role}
                    disabled={editUser._id === currentUser?._id && isSuperadmin}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                  >
                    <option value="member">Member</option>
                    <option value="kurir">Kurir</option>
                    <option value="staf">Staf Outlet</option>
                    {isSuperadmin && <option value="admin">Admin Outlet</option>}
                    {isSuperadmin && <option value="superadmin">Superadmin</option>}
                  </select>
                </div>
                {isSuperadmin && (
                  <div className="field-group">
                    <label className="field-label">Saldo Poin</label>
                    <input
                      type="number"
                      min="0"
                      className="field-input"
                      value={editForm.points}
                      onChange={(e) => setEditForm({ ...editForm, points: e.target.value })}
                    />
                  </div>
                )}
              </div>

              <div style={{ padding: 14, borderRadius: 16, background: 'var(--bg-subtle)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 13, color: 'var(--brand-primary)' }}>
                  <KeyRound size={15} /> Reset Kata Sandi (Opsional)
                </div>
                <input
                  type="password"
                  className="field-input"
                  style={{ background: '#fff' }}
                  placeholder="Kosongkan jika tidak ingin mengganti sandi"
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                />
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                  Minimal 8 karakter dengan huruf besar, huruf kecil, dan angka. Sesi lama otomatis keluar & kunci gagal login langsung dibuka.
                </div>
              </div>

              {isSuperadmin && editUser.twoFactor?.enabled && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 14, background: '#FFF4E5', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#9A5B13' }}>
                  <input
                    type="checkbox"
                    checked={editForm.resetTwoFactor}
                    onChange={(e) => setEditForm({ ...editForm, resetTwoFactor: e.target.checked })}
                  />
                  <ShieldOff size={15} /> Nonaktifkan / Reset 2FA akun ini (jika perangkat Authenticator hilang)
                </label>
              )}

              <SpringButton type="submit" disabled={savingEdit} className="btn btn-primary btn-block" style={{ marginTop: 4 }}>
                {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan Akun'}
              </SpringButton>
            </form>
          )}
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}

function formatChatClock(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    if (sameDay) {
      return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(d);
    }
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' }).format(d);
  } catch {
    return '';
  }
}

function chatAvatarStyle(name = '') {
  const palette = [
    ['#E6F2EF', '#156156'],
    ['#FAEDE7', '#C86438'],
    ['#E7F0FD', '#1266D4'],
    ['#FDF3E3', '#A85E12'],
    ['#EFE9FA', '#6B3FA0'],
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) % 997;
  const [bg, fg] = palette[Math.abs(hash) % palette.length];
  return { background: bg, color: fg };
}

function getInitials(name = 'P') {
  return String(name || 'P')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'P';
}

const OUTLET_QUICK_REPLIES = [
  'Siap kak, segera kami proses ya!',
  'Kurir sedang menuju lokasi jemput.',
  'Cucian sudah selesai & siap diantar.',
  'Terima kasih kak telah memakai LaundryKu!',
];

export function ChatInboxPage() {
  const { showToast } = useToast();
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeKey, setActiveKey] = useState('');
  const [mobileRoomOpen, setMobileRoomOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('all');
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const activeKeyRef = useRef('');
  activeKeyRef.current = activeKey;

  const loadThreads = useCallback(async () => {
    try {
      const res = await api.get('/api/chat/threads');
      const list = res.data || [];
      setThreads(list);
      if (!activeKeyRef.current && list[0]) setActiveKey(list[0].threadKey);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadThreads().catch((err) => showToast(err.message || 'Gagal memuat percakapan.', 'error'));
    const t = setInterval(() => {
      if (!document.hidden) loadThreads().catch(() => {});
    }, 8000);
    return () => clearInterval(t);
  }, [loadThreads, showToast]);

  useEffect(() => {
    if (!activeKey) return;
    const fetchMsgs = () => {
      api.get(`/api/chat/messages?threadKey=${encodeURIComponent(activeKey)}`).then((r) => setMessages(r.data || [])).catch(() => {});
    };
    fetchMsgs();
    const timer = setInterval(() => {
      if (!document.hidden) fetchMsgs();
    }, 6000);
    return () => clearInterval(timer);
  }, [activeKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeKey]);

  const sendReplyText = async (text) => {
    const clean = String(text || '').trim();
    if (!clean || !activeKey || sending) return;
    setSending(true);
    try {
      const res = await api.post('/api/chat/messages', { threadKey: activeKey, body: clean });
      setMessages((prev) => [...prev, res.data]);
      setReply('');
      loadThreads().catch(() => {});
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const sendReply = (e) => {
    e.preventDefault();
    sendReplyText(reply);
  };

  const unreadTotal = threads.reduce((acc, t) => acc + Number(t.unreadCount || 0), 0);
  const filteredThreads = threads.filter((t) => {
    if (filterMode === 'unread' && !(t.unreadCount > 0)) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        String(t.memberName || '').toLowerCase().includes(q) ||
        String(t.lastMessage || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeThread = threads.find((t) => t.threadKey === activeKey) || null;

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Chat Pelanggan Outlet</h1>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--ink-secondary)' }}>
              Pilih pelanggan dari daftar untuk membalas pesan secara real-time.
            </p>
          </div>
          {unreadTotal > 0 && (
            <span className="badge badge-terracotta" style={{ fontSize: 12, padding: '6px 12px' }}>
              {unreadTotal} pesan belum dibaca
            </span>
          )}
        </div>

        {loading ? (
          <div className="surface-card shopee-chat-shell" style={{ padding: 16, gap: 16 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <SkeletonBlock height={40} radius={12} />
              <SkeletonBlock height={62} radius={14} />
              <SkeletonBlock height={62} radius={14} />
              <SkeletonBlock height={62} radius={14} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <SkeletonBlock height={52} radius={14} />
              <SkeletonBlock height={44} width="68%" radius={16} />
              <SkeletonBlock height={44} width="58%" radius={16} style={{ alignSelf: 'flex-end' }} />
            </div>
          </div>
        ) : threads.length === 0 ? (
          <EmptyState icon={MessageCircle} title="Belum ada pesan masuk" description="Pesan dari pelanggan melalui aplikasi Web maupun Android akan tampil di sini." />
        ) : (
          <div className={`surface-card shopee-chat-shell ${mobileRoomOpen ? 'mobile-room-open' : ''}`}>
            {/* Left Sidebar: Shopee-style Searchable Customer Conversation List */}
            <div className="shopee-chat-sidebar">
              <div style={{ padding: 12, borderBottom: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                  <input
                    className="field-input"
                    style={{ padding: '8px 12px 8px 32px', fontSize: 13, borderRadius: 12 }}
                    placeholder="Cari nama pelanggan / pesan..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${filterMode === 'all' ? 'btn-primary' : 'btn-soft'}`}
                    style={{ flex: 1, fontSize: 12 }}
                    onClick={() => setFilterMode('all')}
                  >
                    Semua ({threads.length})
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${filterMode === 'unread' ? 'btn-primary' : 'btn-soft'}`}
                    style={{ flex: 1, fontSize: 12 }}
                    onClick={() => setFilterMode('unread')}
                  >
                    Belum Dibaca ({threads.filter((t) => t.unreadCount > 0).length})
                  </button>
                </div>
              </div>

              <div className="shopee-chat-list">
                {filteredThreads.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', fontSize: 13, color: 'var(--ink-muted)' }}>
                    Tidak ada percakapan yang cocok.
                  </div>
                ) : (
                  filteredThreads.map((t) => {
                    const isSelected = activeKey === t.threadKey;
                    const av = chatAvatarStyle(t.memberName);
                    return (
                      <button
                        key={t.threadKey}
                        type="button"
                        className={`shopee-chat-row ${isSelected ? 'active' : ''}`}
                        onClick={() => {
                          setActiveKey(t.threadKey);
                          setMobileRoomOpen(true);
                        }}
                      >
                        <div
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: 999,
                            ...av,
                            fontWeight: 800,
                            fontSize: 13.5,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {getInitials(t.memberName)}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                            <strong style={{ fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--ink-primary)' }}>
                              {t.memberName}
                            </strong>
                            <span style={{ fontSize: 11, color: t.unreadCount > 0 ? 'var(--accent-terracotta)' : 'var(--ink-muted)', fontWeight: t.unreadCount > 0 ? 700 : 500, flexShrink: 0 }}>
                              {formatChatClock(t.lastAt)}
                            </span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 3 }}>
                            <span
                              style={{
                                fontSize: 12.5,
                                color: t.unreadCount > 0 ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                                fontWeight: t.unreadCount > 0 ? 700 : 400,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {t.lastMessage || 'Belum ada pesan'}
                            </span>
                            {t.unreadCount > 0 && (
                              <span
                                style={{
                                  minWidth: 20,
                                  height: 20,
                                  padding: '0 6px',
                                  borderRadius: 99,
                                  background: 'var(--accent-terracotta)',
                                  color: '#fff',
                                  fontSize: 11,
                                  fontWeight: 800,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                }}
                              >
                                {t.unreadCount > 99 ? '99+' : t.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Pane: Shopee-style Active Chat Room */}
            <div className="shopee-chat-room">
              {activeThread ? (
                <>
                  <div
                    style={{
                      padding: '12px 16px',
                      background: 'var(--bg-surface)',
                      borderBottom: '1px solid var(--border-hairline)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm shopee-chat-back-btn"
                      style={{ padding: 6 }}
                      onClick={() => setMobileRoomOpen(false)}
                      aria-label="Kembali ke daftar chat"
                    >
                      <ArrowLeft size={18} />
                    </button>
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 999,
                        ...chatAvatarStyle(activeThread.memberName),
                        fontWeight: 800,
                        fontSize: 13,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {getInitials(activeThread.memberName)}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: 14.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {activeThread.memberName}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--brand-primary)', fontWeight: 600 }}>
                        ● Pelanggan LaundryKu
                      </div>
                    </div>
                  </div>

                  <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {messages.map((m) => {
                      const outletSide = m.senderRole !== 'member';
                      return (
                        <div
                          key={m._id}
                          style={{
                            alignSelf: outletSide ? 'flex-end' : 'flex-start',
                            maxWidth: '80%',
                            padding: '10px 14px',
                            borderRadius: outletSide ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                            background: outletSide ? 'linear-gradient(135deg, #1E8272 0%, #156156 100%)' : '#fff',
                            color: outletSide ? '#fff' : 'var(--ink-primary)',
                            border: outletSide ? 'none' : '1px solid var(--border-hairline)',
                            boxShadow: 'var(--shadow-xs)',
                          }}
                        >
                          <div style={{ fontSize: 11, fontWeight: 700, opacity: outletSide ? 0.85 : 1, color: outletSide ? '#B6F5E8' : 'var(--brand-primary)', marginBottom: 3 }}>
                            {m.senderName}
                          </div>
                          <div style={{ fontSize: 13.5, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{m.body}</div>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 4, fontSize: 10.5, opacity: 0.78, marginTop: 4 }}>
                            <span>{formatChatClock(m.createdAt)}</span>
                            {outletSide && <CheckCheck size={13} />}
                          </div>
                        </div>
                      );
                    })}
                    <div ref={bottomRef} />
                  </div>

                  {/* Quick-Reply Chips */}
                  <div style={{ padding: '8px 12px 4px', background: 'var(--bg-surface)', borderTop: '1px solid var(--border-hairline)', display: 'flex', gap: 6, overflowX: 'auto' }}>
                    {OUTLET_QUICK_REPLIES.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendReplyText(q)}
                        disabled={sending}
                        style={{
                          border: '1px solid var(--border-hairline)',
                          background: 'var(--bg-subtle)',
                          color: 'var(--brand-primary)',
                          borderRadius: 99,
                          padding: '5px 11px',
                          fontSize: 11.5,
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                          cursor: 'pointer',
                        }}
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={sendReply} style={{ padding: '8px 12px 12px', background: 'var(--bg-surface)', display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      className="field-input"
                      style={{ borderRadius: 99, padding: '10px 16px' }}
                      placeholder={`Balas ${activeThread.memberName}...`}
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                    />
                    <SpringButton type="submit" disabled={sending || !reply.trim()} className="btn btn-primary btn-sm" style={{ borderRadius: 99, padding: '10px 16px' }}>
                      <Send size={15} /> Kirim
                    </SpringButton>
                  </form>
                </>
              ) : (
                <div style={{ margin: 'auto', padding: 24, textAlign: 'center', color: 'var(--ink-muted)' }}>
                  <MessageCircle size={36} style={{ opacity: 0.4, marginBottom: 8 }} />
                  <div style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>Pilih pelanggan di sebelah kiri</div>
                  <div style={{ fontSize: 13, marginTop: 4 }}>Semua riwayat percakapan akan tampil di sini.</div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}

export function ReviewsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState('');

  const load = useCallback(() => {
    api
      .get('/api/reviews')
      .then((r) => setReviews(r.data || []))
      .catch((err) => showToast(err.message || 'Gagal memuat ulasan.', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id) => {
    if (!window.confirm('Hapus ulasan ini?')) return;
    try {
      await api.del(`/api/reviews/${id}`);
      showToast('Ulasan dihapus.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const saveReply = async (e) => {
    e.preventDefault();
    if (!replyTarget || !replyText.trim()) return;
    try {
      await api.put(`/api/reviews/${replyTarget._id}/reply`, { adminReply: replyText.trim() });
      showToast('Balasan ulasan berhasil dipublikasikan.');
      setReplyTarget(null);
      setReplyText('');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Ulasan Pelanggan & Balasan Outlet</h1>
        <div className="grid-3">
          {reviews.map((r) => (
            <div key={r._id} className="surface-card-sm card-glow" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 3 }}>
                {Array.from({ length: r.rating }).map((_, idx) => (
                  <Star key={idx} size={15} fill="#D99B26" color="#D99B26" />
                ))}
              </div>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, flex: 1 }}>“{r.comment}”</p>
              {r.adminReply && (
                <div style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--brand-tint)', fontSize: 12.5 }}>
                  <strong style={{ color: 'var(--brand-primary)', display: 'block', marginBottom: 2 }}>Balasan Outlet:</strong>
                  {r.adminReply}
                </div>
              )}
              <div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{r.customerName}</div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{r.serviceSummary}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <SpringButton
                  className="btn btn-soft btn-sm"
                  onClick={() => {
                    setReplyTarget(r);
                    setReplyText(r.adminReply || 'Terima kasih banyak atas kepercayaannya kepada LaundryKu Cirebon!');
                  }}
                >
                  <Send size={13} /> {r.adminReply ? 'Ubah Balasan' : 'Balas'}
                </SpringButton>
                {(user?.role === 'admin' || user?.role === 'superadmin') && (
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(r._id)}>
                    <Trash2 size={13} /> Hapus
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <BottomSheetModal
          open={Boolean(replyTarget)}
          onClose={() => setReplyTarget(null)}
          title="Balas Ulasan Pelanggan"
          subtitle={replyTarget ? `Ulasan dari ${replyTarget.customerName}` : ''}
        >
          <form onSubmit={saveReply} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Balasan Resmi Outlet</label>
              <textarea
                className="field-textarea"
                rows={3}
                required
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block">Publikasikan Balasan</SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}

export function ActivityLogsPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    api
      .get('/api/dashboard/logs')
      .then((r) => setLogs(r.data || []))
      .catch((err) => showToast(err.message || 'Gagal memuat riwayat aktivitas.', 'error'));
  }, [showToast]);

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Riwayat Aktivitas Outlet</h1>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {logs.map((l) => (
            <div key={l._id} className="surface-card-sm" style={{ padding: 14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{l.summary}</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                  {l.actorName} ({l.actorRole})
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{formatDateTime(l.createdAt)}</div>
            </div>
          ))}
        </div>
      </div>
    </PageTransition>
  );
}

export function OutletsPage() {
  const { showToast } = useToast();
  const [outlets, setOutlets] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', address: '', phone: '081122000001', openHours: '07.00 – 21.00 WIB', isMain: false });

  const load = useCallback(() => {
    api
      .get('/api/outlets/all')
      .then((r) => setOutlets(r.data || []))
      .catch((err) => showToast(err.message || 'Gagal memuat cabang outlet.', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/outlets', form);
      showToast('Cabang outlet baru berhasil ditambahkan.');
      setOpen(false);
      setForm({ code: '', name: '', address: '', phone: '081122000001', openHours: '07.00 – 21.00 WIB', isMain: false });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleActive = async (out) => {
    try {
      await api.put(`/api/outlets/${out._id}`, { isActive: !out.isActive });
      showToast(`Status ${out.name} diperbarui.`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Cabang Outlet</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
              Kelola lokasi cabang LaundryKu yang tersedia saat pelanggan memesan.
            </p>
          </div>
          <SpringButton className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
            <Plus size={15} /> Tambah Cabang
          </SpringButton>
        </div>

        <div className="grid-2">
          {outlets.map((out) => (
            <div key={out._id} className="surface-card-sm" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: 16 }}>{out.name}</strong>
                  <span className="badge badge-neutral">{out.code}</span>
                  {out.isMain && <span className="badge badge-teal">Pusat</span>}
                </div>
                <span className={`badge ${out.isActive ? 'badge-success' : 'badge-danger'}`}>
                  {out.isActive ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>
              <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>{out.address}</div>
              <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                {out.phone} · {out.openHours}
              </div>
              <div style={{ marginTop: 4 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleActive(out)}>
                  {out.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              </div>
            </div>
          ))}
        </div>

        <BottomSheetModal open={open} onClose={() => setOpen(false)} title="Tambah Cabang Outlet Baru">
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">Kode Cabang</label>
                <input className="field-input" required placeholder="CPT-03" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
              </div>
              <div className="field-group">
                <label className="field-label">Jam Operasional</label>
                <input className="field-input" value={form.openHours} onChange={(e) => setForm({ ...form, openHours: e.target.value })} />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Nama Cabang</label>
              <input className="field-input" required placeholder="LaundryKu Cipto" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field-group">
              <label className="field-label">Alamat Lengkap</label>
              <textarea className="field-textarea" rows={2} required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="field-group">
              <label className="field-label">Nomor Telepon / WhatsApp</label>
              <input className="field-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block">Simpan Cabang</SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}
