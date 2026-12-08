import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  MapPin,
  Plus,
  Trash2,
  Check,
  User,
  Shield,
  ShieldAlert,
  ShieldCheck,
  LogOut,
  ChevronRight,
  Camera,
  Gift,
  Smartphone,
  Mail,
  Sliders,
  AlertTriangle,
} from 'lucide-react';
import { PageTransition, SpringButton, BottomSheetModal, EmptyState } from '../../components/MotionPrimitives.jsx';
import { MapPicker } from '../../components/MapPicker.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { checkPasswordStrength, formatDateTime } from '../../lib/format.js';

const SCENT_OPTIONS = ['Sakura Lembut', 'Lavender Segar', 'Ocean Breeze', 'Lily Putih', 'Tanpa Pewangi'];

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
      setForm({
        label: 'Kantor',
        recipientName: user?.name || '',
        phone: user?.phone || '',
        fullAddress: '',
        district: 'Cirebon',
        notes: '',
        lat: -6.732023,
        lng: 108.552316,
        isDefault: false,
      });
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
              Simpan rumah, kos, atau kantor untuk pemesanan antar-jemput lebih cepat.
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
              <div
                key={a._id}
                className="surface-card-sm"
                style={{ padding: 18, borderColor: a.isDefault ? 'var(--brand-primary)' : undefined, borderWidth: a.isDefault ? 1.8 : 1 }}
              >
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

export function ProfilePage() {
  const { user, applySession, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [activeSheet, setActiveSheet] = useState(null); // 'profile' | 'security' | '2fa' | 'sessions' | 'email' | 'prefs' | 'deactivate'
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [setPassOtp, setSetPassOtp] = useState('');
  const [saving, setSaving] = useState(false);

  // Preferences
  const [scent, setScent] = useState(user?.preferences?.scent || 'Sakura Lembut');
  const [orderNotif, setOrderNotif] = useState(user?.preferences?.orderNotif !== false);
  const [promoNotif, setPromoNotif] = useState(user?.preferences?.promoNotif !== false);

  // 2FA state
  const [totpSetup, setTotpSetup] = useState(null);
  const [totpCode, setTotpCode] = useState('');
  const [disablePw, setDisablePw] = useState('');
  const [disable2faCode, setDisable2faCode] = useState('');

  // Change Email state
  const [newEmail, setNewEmail] = useState('');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState('');

  // Sessions state
  const [sessions, setSessions] = useState([]);

  // Deactivate state
  const [deactPassword, setDeactPassword] = useState('');
  const [deactConfirm, setDeactConfirm] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setScent(user?.preferences?.scent || 'Sakura Lembut');
    setOrderNotif(user?.preferences?.orderNotif !== false);
    setPromoNotif(user?.preferences?.promoNotif !== false);
  }, [user]);

  const loadSessions = useCallback(async () => {
    try {
      const res = await api.get('/api/auth/sessions');
      setSessions(res.data || []);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    if (activeSheet === 'sessions') loadSessions();
  }, [activeSheet, loadSessions]);

  const isMember = user?.role === 'member';
  const roleBadgeLabel = {
    superadmin: 'SUPERADMIN',
    admin: 'ADMIN OUTLET',
    staf: 'STAF OUTLET',
    kurir: 'KURIR ANTAR-JEMPUT',
  }[user?.role];
  const initials = (user?.name || 'M').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const points = user?.points || 0;
  const target = points >= 500 ? 1000 : points >= 100 ? 500 : 100;
  const pct = Math.min(100, Math.round((points / target) * 100));
  const pwCheck = checkPasswordStrength(newPassword);

  const handleAvatarFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => showToast('File gambar tidak valid atau rusak.', 'error');
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        const size = 200;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        try {
          await api.put('/api/auth/profile', { avatarUrl: dataUrl });
          await refreshUser();
          showToast('Foto profil diperbarui.');
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/api/auth/profile', { name, phone });
      await refreshUser();
      setActiveSheet(null);
      showToast(res.pesan || 'Profil berhasil diperbarui.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/api/auth/profile', { preferences: { scent, orderNotif, promoNotif } });
      await refreshUser();
      setActiveSheet(null);
      showToast('Preferensi cucian & notifikasi disimpan.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (!pwCheck.valid) {
      showToast('Kata sandi baru wajib minimal 8 karakter, huruf besar, huruf kecil, dan angka.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = { newPassword };
      if (user?.hasPassword) payload.currentPassword = currentPassword;
      else payload.setPasswordOtp = setPassOtp;
      const res = await api.put('/api/auth/profile', payload);
      if (res.token && res.data) applySession(res.token, res.data);
      else await refreshUser();
      setCurrentPassword('');
      setNewPassword('');
      setSetPassOtp('');
      setActiveSheet(null);
      showToast(res.pesan || 'Kata sandi diperbarui.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const requestSetPasswordOtp = async () => {
    try {
      const res = await api.post('/api/auth/request-set-password-otp', {});
      showToast(res.pesan);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const startTotpSetup = async () => {
    try {
      const res = await api.post('/api/auth/2fa/totp/setup', {});
      setTotpSetup(res.data);
      setTotpCode('');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const enableTotp = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/auth/2fa/totp/enable', { code: totpCode });
      await refreshUser();
      setTotpSetup(null);
      setTotpCode('');
      showToast(res.pesan);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const enableEmail2FA = async () => {
    try {
      const res = await api.post('/api/auth/2fa/email/enable', {});
      await refreshUser();
      showToast(res.pesan);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const requestDisable2FAOtp = async () => {
    try {
      const res = await api.post('/api/auth/2fa/disable/request-otp', {});
      showToast(res.pesan);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const disable2FA = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/auth/2fa/disable', {
        currentPassword: disablePw,
        code: disable2faCode,
      });
      await refreshUser();
      setDisablePw('');
      setDisable2faCode('');
      showToast(res.pesan);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleLogoutAllOthers = async () => {
    try {
      const res = await api.post('/api/auth/logout-all', { keepCurrent: true });
      if (res.data?.token && res.data?.user) {
        applySession(res.data.token, res.data.user);
      }
      showToast(res.pesan);
      loadSessions();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const requestEmailChange = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/auth/change-email/request', { newEmail });
      setEmailOtpSent(true);
      showToast(res.pesan);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const confirmEmailChange = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/auth/change-email/confirm', { newEmail, code: emailOtp });
      await refreshUser();
      setEmailOtpSent(false);
      setNewEmail('');
      setEmailOtp('');
      setActiveSheet(null);
      showToast(res.pesan);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeactivate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/auth/deactivate', {
        password: deactPassword,
        confirmText: deactConfirm,
      });
      showToast(res.pesan, 'info');
      logout();
      navigate('/masuk', { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <PageTransition>
      <div style={{ maxWidth: 660, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h1 style={{ margin: 0, fontSize: 'clamp(26px, 3.2vw, 34px)', fontWeight: 800 }}>Profil & Keamanan</h1>

        {/* Obsidian Metallic Membership Pass with Uploadable Avatar */}
        <div className="wallet-pass wallet-pass-obsidian">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  style={{ width: 58, height: 58, borderRadius: 999, objectFit: 'cover', border: '2px solid rgba(255,255,255,0.4)' }}
                />
              ) : (
                <div style={{ width: 58, height: 58, borderRadius: 999, background: 'var(--brand-primary)', color: '#fff', fontWeight: 800, fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {initials}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Ubah foto profil"
                style={{
                  position: 'absolute',
                  right: -2,
                  bottom: -2,
                  width: 24,
                  height: 24,
                  borderRadius: 99,
                  border: '2px solid #1E2421',
                  background: '#fff',
                  color: '#11181C',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <Camera size={12} />
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarFile} />
            </div>

            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 19, fontWeight: 800 }}>{user?.name}</div>
              <div style={{ fontSize: 13, opacity: 0.8 }}>{user?.email} {user?.phone ? `· ${user.phone}` : ''}</div>
              <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                <span style={{ padding: '2px 9px', borderRadius: 99, background: 'rgba(120,223,202,0.2)', color: '#78DFCA', fontSize: 10.5, fontWeight: 700 }}>
                  {user?.twoFactor?.enabled ? `2FA Aktif (${user.twoFactor.method.toUpperCase()})` : '2FA Belum Aktif'}
                </span>
                {user?.hasGoogleLinked && (
                  <span style={{ padding: '2px 9px', borderRadius: 99, background: 'rgba(255,255,255,0.14)', fontSize: 10.5, fontWeight: 700 }}>
                    Google Terhubung
                  </span>
                )}
              </div>
            </div>
          </div>

          {isMember ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, gap: 8, flexWrap: 'wrap' }}>
                <span style={{ padding: '4px 11px', borderRadius: 99, background: 'rgba(255,255,255,0.14)', fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                  {(user?.tier || 'Bronze').toUpperCase()} MEMBER
                </span>
                <Link to="/member/poin" style={{ fontSize: 13, fontWeight: 700, color: '#78DFCA' }}>
                  {points} Poin · Tukar Hadiah →
                </Link>
              </div>

              <div style={{ marginTop: 10, height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: '#78DFCA', borderRadius: 99 }} />
              </div>
              <div style={{ fontSize: 11.5, opacity: 0.72, marginTop: 8 }}>
                Parfum pilihan: {user?.preferences?.scent || 'Sakura Lembut'} · +1 poin tiap Rp 1.000 lunas
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, gap: 8, flexWrap: 'wrap' }}>
              <span style={{ padding: '4px 11px', borderRadius: 99, background: 'rgba(255,255,255,0.14)', fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                {roleBadgeLabel || 'TIM OPERASIONAL'}
              </span>
              <span style={{ fontSize: 12, opacity: 0.78 }}>
                Kelola sandi, 2FA, email & sesi perangkat aktif
              </span>
            </div>
          )}
        </div>

        {/* Account & Laundry Preferences Group */}
        <div className="ios-grouped-list">
          <button type="button" className="ios-grouped-row" onClick={() => setActiveSheet('profile')}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--brand-tint)', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <User size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Data Diri & Nomor HP</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Ubah nama lengkap dan nomor WhatsApp aktif</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--ink-muted)" />
          </button>

          {isMember && (
            <>
              <Link to="/member/poin" className="ios-grouped-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 12, background: '#FFF4E5', color: '#B4690E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Gift size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>Poin & Tukar Voucher ({points} Poin)</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Lihat riwayat poin dan tukar diskon cucian</div>
                  </div>
                </div>
                <ChevronRight size={17} color="var(--ink-muted)" />
              </Link>

              <button type="button" className="ios-grouped-row" onClick={() => setActiveSheet('prefs')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--brand-tint)', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Sliders size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>Preferensi Parfum & Notifikasi</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Parfum: {user?.preferences?.scent || 'Sakura Lembut'}</div>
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
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Klaim garansi cuci ulang & diskusi langsung</div>
                  </div>
                </div>
                <ChevronRight size={17} color="var(--ink-muted)" />
              </Link>
            </>
          )}
        </div>

        {/* Security Center Group */}
        <div className="ios-grouped-list">
          <button type="button" className="ios-grouped-row" onClick={() => setActiveSheet('2fa')}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: user?.twoFactor?.enabled ? 'var(--brand-tint)' : 'var(--bg-tray)', color: user?.twoFactor?.enabled ? 'var(--brand-primary)' : 'var(--ink-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldCheck size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Verifikasi 2 Langkah (2FA)</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  {user?.twoFactor?.enabled
                    ? `Aktif via ${user.twoFactor.method === 'totp' ? 'Aplikasi Authenticator' : 'OTP Email'}`
                    : 'Tambahkan lapisan perlindungan saat masuk akun'}
                </div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--ink-muted)" />
          </button>

          <button type="button" className="ios-grouped-row" onClick={() => setActiveSheet('security')}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--bg-tray)', color: 'var(--ink-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Shield size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>{user?.hasPassword ? 'Ubah Kata Sandi' : 'Buat Kata Sandi Akun'}</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Perbarui sandi & keluarkan perangkat lain otomatis</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--ink-muted)" />
          </button>

          <button type="button" className="ios-grouped-row" onClick={() => setActiveSheet('email')}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--bg-tray)', color: 'var(--ink-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Mail size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Ganti Alamat Email</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{user?.email} · Memerlukan verifikasi OTP</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--ink-muted)" />
          </button>

          <button type="button" className="ios-grouped-row" onClick={() => setActiveSheet('sessions')}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--bg-tray)', color: 'var(--ink-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Smartphone size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Perangkat & Riwayat Login</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Pantau sesi masuk & keluar dari semua perangkat lain</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--ink-muted)" />
          </button>

          {user?.role !== 'superadmin' && (
            <button type="button" className="ios-grouped-row" onClick={() => setActiveSheet('deactivate')}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--status-danger-bg)', color: 'var(--status-danger)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--status-danger)' }}>Nonaktifkan Akun</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Tutup sementara akses akun Anda secara mandiri</div>
                </div>
              </div>
              <ChevronRight size={17} color="var(--ink-muted)" />
            </button>
          )}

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

        {/* Sheet 1: Edit Profile */}
        <BottomSheetModal open={activeSheet === 'profile'} onClose={() => setActiveSheet(null)} title="Edit Data Diri">
          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Nama Lengkap</label>
              <input className="field-input" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Nomor WhatsApp / HP</label>
              <input className="field-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0812xxxxxxxx" />
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Profil'}
            </SpringButton>
          </form>
        </BottomSheetModal>

        {/* Sheet 2: Preferences */}
        <BottomSheetModal open={activeSheet === 'prefs'} onClose={() => setActiveSheet(null)} title="Preferensi Parfum & Notifikasi">
          <form onSubmit={handleSavePrefs} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field-group">
              <label className="field-label">Aroma Parfum Favorit</label>
              <select className="field-select" value={scent} onChange={(e) => setScent(e.target.value)}>
                {SCENT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 14 }}>
              <span>Notifikasi pembaruan status pesanan</span>
              <input type="checkbox" checked={orderNotif} onChange={(e) => setOrderNotif(e.target.checked)} />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 14 }}>
              <span>Info voucher & promo musiman</span>
              <input type="checkbox" checked={promoNotif} onChange={(e) => setPromoNotif(e.target.checked)} />
            </label>
            <SpringButton type="submit" className="btn btn-primary btn-block" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Preferensi'}
            </SpringButton>
          </form>
        </BottomSheetModal>

        {/* Sheet 3: Change / Create Password */}
        <BottomSheetModal open={activeSheet === 'security'} onClose={() => setActiveSheet(null)} title={user?.hasPassword ? 'Ubah Kata Sandi' : 'Buat Kata Sandi Baru'}>
          <form onSubmit={handleSavePassword} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {user?.hasPassword ? (
              <div className="field-group">
                <label className="field-label">Kata Sandi Saat Ini</label>
                <input type="password" className="field-input" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              </div>
            ) : (
              <div className="field-group">
                <label className="field-label">Kode OTP Email (Wajib untuk Akun Google)</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="field-input" required maxLength={6} placeholder="6 digit OTP" value={setPassOtp} onChange={(e) => setSetPassOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                  <button type="button" className="btn btn-soft btn-sm" onClick={requestSetPasswordOtp}>Kirim OTP</button>
                </div>
              </div>
            )}
            <div className="field-group">
              <label className="field-label">Kata Sandi Baru</label>
              <input type="password" className="field-input" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimal 8 karakter, huruf besar, kecil & angka" />
              {newPassword && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                  {[
                    [pwCheck.rules.length, 'Min. 8 karakter'],
                    [pwCheck.rules.upper, 'Huruf besar'],
                    [pwCheck.rules.lower, 'Huruf kecil'],
                    [pwCheck.rules.digit, 'Angka'],
                  ].map(([ok, lbl]) => (
                    <span key={lbl} className={`badge ${ok ? 'badge-teal' : 'badge-neutral'}`} style={{ fontSize: 11 }}>
                      {ok ? '✓' : '·'} {lbl}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" disabled={saving}>
              {saving ? 'Memperbarui...' : 'Simpan Kata Sandi'}
            </SpringButton>
          </form>
        </BottomSheetModal>

        {/* Sheet 4: 2FA Center */}
        <BottomSheetModal open={activeSheet === '2fa'} onClose={() => { setActiveSheet(null); setTotpSetup(null); }} title="Verifikasi 2 Langkah (2FA)">
          {user?.twoFactor?.enabled ? (
            <form onSubmit={disable2FA} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="surface-card-sm" style={{ padding: 14, background: 'var(--brand-tint)' }}>
                <strong style={{ color: 'var(--brand-primary)' }}>
                  2FA Aktif ({user.twoFactor.method === 'totp' ? 'Aplikasi Authenticator' : 'OTP Email'})
                </strong>
                <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4 }}>
                  Setiap proses masuk baru memerlukan kode 6 digit tambahan.
                </div>
              </div>
              {user.hasPassword ? (
                <div className="field-group">
                  <label className="field-label">Konfirmasi Kata Sandi Saat Ini</label>
                  <input type="password" className="field-input" required value={disablePw} onChange={(e) => setDisablePw(e.target.value)} />
                </div>
              ) : (
                <div className="field-group">
                  <label className="field-label">
                    {user.twoFactor.method === 'totp'
                      ? 'Kode 6 Digit Authenticator'
                      : 'Kode OTP Email (Konfirmasi Nonaktifkan 2FA)'}
                  </label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="field-input"
                      required
                      maxLength={6}
                      placeholder="6 digit kode"
                      value={disable2faCode}
                      onChange={(e) => setDisable2faCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                    {user.twoFactor.method !== 'totp' && (
                      <button type="button" className="btn btn-soft btn-sm" onClick={requestDisable2FAOtp}>
                        Kirim OTP
                      </button>
                    )}
                  </div>
                </div>
              )}
              <SpringButton type="submit" className="btn btn-danger btn-block">Nonaktifkan 2FA</SpringButton>
            </form>
          ) : totpSetup ? (
            <form onSubmit={enableTotp} style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
              <div style={{ padding: 12, background: '#fff', borderRadius: 16, border: '1px solid var(--border-hairline)' }}>
                <QRCodeSVG value={totpSetup.otpauthUrl} size={170} />
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)', textAlign: 'center' }}>
                Pindai QR dengan Google Authenticator / Authy, atau masukkan kode rahasia manual:
                <div style={{ fontFamily: 'monospace', fontWeight: 800, marginTop: 4, color: 'var(--ink-primary)' }}>{totpSetup.secret}</div>
              </div>
              <div className="field-group" style={{ width: '100%' }}>
                <label className="field-label">Masukkan Kode 6 Digit Authenticator</label>
                <input className="field-input" required maxLength={6} value={totpCode} onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" />
              </div>
              <SpringButton type="submit" className="btn btn-primary btn-block">Aktifkan Authenticator</SpringButton>
            </form>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)' }}>
                Pilih metode keamanan tambahan setiap kali Anda masuk ke akun LaundryKu:
              </p>
              <SpringButton className="btn btn-primary btn-block" onClick={startTotpSetup}>
                Aktifkan Aplikasi Authenticator (QR TOTP)
              </SpringButton>
              <SpringButton className="btn btn-secondary btn-block" onClick={enableEmail2FA}>
                Aktifkan OTP Email Setiap Masuk
              </SpringButton>
            </div>
          )}
        </BottomSheetModal>

        {/* Sheet 5: Change Email */}
        <BottomSheetModal open={activeSheet === 'email'} onClose={() => { setActiveSheet(null); setEmailOtpSent(false); }} title="Ganti Alamat Email">
          {!emailOtpSent ? (
            <form onSubmit={requestEmailChange} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field-group">
                <label className="field-label">Alamat Email Baru</label>
                <input type="email" className="field-input" required placeholder="emailbaru@gmail.com" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
              </div>
              <SpringButton type="submit" className="btn btn-primary btn-block">Kirim Kode Verifikasi</SpringButton>
            </form>
          ) : (
            <form onSubmit={confirmEmailChange} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>Kode 6 digit dikirim ke <strong>{newEmail}</strong>.</div>
              <div className="field-group">
                <label className="field-label">Kode OTP</label>
                <input className="field-input" required maxLength={6} value={emailOtp} onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} />
              </div>
              <SpringButton type="submit" className="btn btn-primary btn-block">Konfirmasi Email Baru</SpringButton>
            </form>
          )}
        </BottomSheetModal>

        {/* Sheet 6: Active Sessions */}
        <BottomSheetModal open={activeSheet === 'sessions'} onClose={() => setActiveSheet(null)} title="Perangkat & Riwayat Login">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <SpringButton className="btn btn-terracotta btn-block btn-sm" onClick={handleLogoutAllOthers}>
              Keluar dari Semua Perangkat Lain
            </SpringButton>
            {sessions.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--ink-muted)', textAlign: 'center', padding: 12 }}>Belum ada riwayat sesi.</div>
            ) : (
              sessions.map((s) => (
                <div key={s._id} className="surface-card-sm" style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{s.deviceName} ({s.platform})</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{formatDateTime(s.createdAt)} · IP {s.ipAddress || '-'}</div>
                  </div>
                  <span className={`badge ${s.isCurrentVersion ? 'badge-success' : 'badge-neutral'}`}>
                    {s.isCurrentVersion ? 'Aktif' : 'Keluar'}
                  </span>
                </div>
              ))
            )}
          </div>
        </BottomSheetModal>

        {/* Sheet 7: Deactivate Account */}
        <BottomSheetModal open={activeSheet === 'deactivate'} onClose={() => setActiveSheet(null)} title="Nonaktifkan Akun">
          <form onSubmit={handleDeactivate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              Akun yang dinonaktifkan akan langsung keluar dari semua perangkat dan tidak dapat dipakai masuk sampai diaktifkan kembali oleh outlet.
            </p>
            {user?.hasPassword ? (
              <div className="field-group">
                <label className="field-label">Masukkan Kata Sandi untuk Konfirmasi</label>
                <input type="password" className="field-input" required value={deactPassword} onChange={(e) => setDeactPassword(e.target.value)} />
              </div>
            ) : (
              <div className="field-group">
                <label className="field-label">Ketik NONAKTIFKAN untuk Konfirmasi</label>
                <input className="field-input" required placeholder="NONAKTIFKAN" value={deactConfirm} onChange={(e) => setDeactConfirm(e.target.value)} />
              </div>
            )}
            <SpringButton type="submit" className="btn btn-danger btn-block">Nonaktifkan Akun Saya</SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}
