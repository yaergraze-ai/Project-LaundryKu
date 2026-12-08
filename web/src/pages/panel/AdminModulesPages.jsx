import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Plus, Trash2, Send, Star, MessageCircle } from 'lucide-react';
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
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'staf' });
  const isSuperadmin = currentUser?.role === 'superadmin';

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

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Pengguna & Tim Operasional</h1>
          <SpringButton className="btn btn-primary" onClick={() => setOpen(true)}>
            <Plus size={16} /> Tambah Akun
          </SpringButton>
        </div>

        <div className="grid-2">
          {users.map((u) => (
            <div key={u._id} className="surface-card-sm" style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong>{u.name}</strong>
                  <span className="badge badge-teal">{u.role}</span>
                  <span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>{u.isActive ? 'Aktif' : 'Nonaktif'}</span>
                  {u.isLocked && <span className="badge badge-warn">Terkunci</span>}
                </div>
                <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4 }}>{u.email}</div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{u.phone || '-'} · {u.points || 0} poin</div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {u.isLocked && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => unlockAccount(u)}>
                    Buka Kunci
                  </button>
                )}
                {u._id !== currentUser?._id && (isSuperadmin || u.role !== 'superadmin') && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleActive(u)}>
                    {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                )}
              </div>
            </div>
          ))}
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
                  <option value="admin">Admin</option>
                  {isSuperadmin && <option value="superadmin">Superadmin</option>}
                  <option value="member">Member</option>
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
                <input type="password" required minLength={8} className="field-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" style={{ marginTop: 6 }}>Buat Akun</SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}

export function ChatInboxPage() {
  const { showToast } = useToast();
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeKey, setActiveKey] = useState('');
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');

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

  const sendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !activeKey) return;
    try {
      const res = await api.post('/api/chat/messages', { threadKey: activeKey, body: reply.trim() });
      setMessages((prev) => [...prev, res.data]);
      setReply('');
      loadThreads().catch(() => {});
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Chat Pelanggan Outlet</h1>
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 16 }}>
            <div className="surface-card-sm" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <SkeletonBlock height={58} radius={14} />
              <SkeletonBlock height={58} radius={14} />
              <SkeletonBlock height={58} radius={14} />
            </div>
            <div className="surface-card-sm" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, height: 320 }}>
              <SkeletonBlock height={44} width="72%" radius={16} />
              <SkeletonBlock height={44} width="64%" radius={16} style={{ alignSelf: 'flex-end' }} />
              <SkeletonBlock height={44} width="58%" radius={16} />
            </div>
          </div>
        ) : threads.length === 0 ? (
          <EmptyState icon={MessageCircle} title="Belum ada pesan masuk" description="Pesan dari pelanggan melalui aplikasi Web maupun Android akan tampil di sini." />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 16 }}>
            <div className="surface-card-sm" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {threads.map((t) => (
                <button
                  key={t.threadKey}
                  type="button"
                  onClick={() => setActiveKey(t.threadKey)}
                  style={{
                    border: 'none',
                    borderRadius: 14,
                    padding: 12,
                    textAlign: 'left',
                    cursor: 'pointer',
                    background: activeKey === t.threadKey ? 'var(--brand-tint)' : 'var(--bg-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: 14 }}>{t.memberName}</strong>
                    {t.unreadCount > 0 && <span className="badge badge-terracotta">{t.unreadCount} baru</span>}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t.lastMessage}
                  </div>
                </button>
              ))}
            </div>

            <div className="surface-card-sm" style={{ display: 'flex', flexDirection: 'column', height: 480, overflow: 'hidden' }}>
              <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--bg-subtle)' }}>
                {messages.map((m) => {
                  const outletSide = m.senderRole !== 'member';
                  return (
                    <div
                      key={m._id}
                      style={{
                        alignSelf: outletSide ? 'flex-end' : 'flex-start',
                        maxWidth: '82%',
                        padding: '10px 14px',
                        borderRadius: 16,
                        background: outletSide ? 'var(--brand-primary)' : '#fff',
                        color: outletSide ? '#fff' : 'var(--ink-primary)',
                        border: outletSide ? 'none' : '1px solid var(--border-hairline)',
                      }}
                    >
                      <div style={{ fontSize: 13.5 }}>{m.body}</div>
                      <div style={{ fontSize: 10.5, opacity: 0.72, marginTop: 4 }}>{m.senderName} · {formatDateTime(m.createdAt)}</div>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={sendReply} style={{ padding: 12, borderTop: '1px solid var(--border-hairline)', display: 'flex', gap: 8 }}>
                <input className="field-input" placeholder="Balas pesan pelanggan..." value={reply} onChange={(e) => setReply(e.target.value)} />
                <SpringButton type="submit" className="btn btn-primary btn-sm"><Send size={15} /> Balas</SpringButton>
              </form>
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
