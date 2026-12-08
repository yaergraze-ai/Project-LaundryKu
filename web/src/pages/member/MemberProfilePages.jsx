import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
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
  Monitor,
  Mail,
  Sliders,
  AlertTriangle,
  Eye,
  EyeOff,
  Lock,
  KeyRound,
  ArrowRight,
  ArrowDown,
  ArrowLeft,
  Sparkles,
  Copy,
  Clipboard,
  QrCode,
  Phone,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import {
  PageTransition,
  AnimatedCard,
  SpringButton,
  BottomSheetModal,
  EmptyState,
  SPRING_SNAPPY,
  SPRING_GENTLE,
} from '../../components/MotionPrimitives.jsx';
import { MapPicker } from '../../components/MapPicker.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { checkPasswordStrength, formatDateTime } from '../../lib/format.js';

const SCENT_OPTIONS = [
  { name: 'Sakura Lembut', tag: 'Floral halus' },
  { name: 'Lavender Segar', tag: 'Menenangkan' },
  { name: 'Ocean Breeze', tag: 'Segar dingin' },
  { name: 'Lily Putih', tag: 'Elegan bersih' },
  { name: 'Tanpa Pewangi', tag: 'Sensitif / bayi' },
];

function SecurityHeroBanner({ icon: Icon, title, subtitle, tone = 'teal' }) {
  const palette =
    tone === 'danger'
      ? {
          bg: 'linear-gradient(135deg, rgba(197,48,48,0.09) 0%, rgba(200,100,56,0.06) 100%)',
          border: 'rgba(197,48,48,0.18)',
          iconBg: 'var(--status-danger-bg)',
          iconColor: 'var(--status-danger)',
        }
      : tone === 'sapphire'
        ? {
            bg: 'linear-gradient(135deg, rgba(13,92,194,0.09) 0%, rgba(21,97,86,0.07) 100%)',
            border: 'rgba(13,92,194,0.18)',
            iconBg: 'var(--status-info-bg)',
            iconColor: 'var(--status-info)',
          }
        : {
            bg: 'linear-gradient(135deg, rgba(21,97,86,0.10) 0%, rgba(120,223,202,0.12) 100%)',
            border: 'rgba(21,97,86,0.18)',
            iconBg: '#FFFFFF',
            iconColor: 'var(--brand-primary)',
          };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={SPRING_GENTLE}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 13,
        padding: '13px 15px',
        borderRadius: 18,
        background: palette.bg,
        border: `1px solid ${palette.border}`,
      }}
    >
      <motion.div
        initial={{ scale: 0.8, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={SPRING_SNAPPY}
        style={{
          width: 42,
          height: 42,
          borderRadius: 14,
          background: palette.iconBg,
          color: palette.iconColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          boxShadow: '0 6px 16px rgba(17,24,28,0.07)',
        }}
      >
        <Icon size={20} />
      </motion.div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--ink-primary)' }}>{title}</div>
        <div style={{ fontSize: 12.2, color: 'var(--ink-secondary)', marginTop: 2, lineHeight: 1.45 }}>{subtitle}</div>
      </div>
    </motion.div>
  );
}

function ModernPasswordInput({ label, value, onChange, placeholder, required = true, autoComplete, icon: Icon = Lock, error }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field-group">
      {label && <label className="field-label">{label}</label>}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <span
          style={{
            position: 'absolute',
            left: 14,
            color: 'var(--ink-muted)',
            display: 'flex',
            pointerEvents: 'none',
          }}
        >
          <Icon size={16} />
        </span>
        <input
          type={visible ? 'text' : 'password'}
          className="field-input"
          required={required}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          style={{
            paddingLeft: 42,
            paddingRight: 44,
            borderColor: error ? 'var(--status-danger)' : undefined,
          }}
        />
        <motion.button
          type="button"
          whileTap={{ scale: 0.86 }}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          style={{
            position: 'absolute',
            right: 8,
            width: 32,
            height: 32,
            borderRadius: 10,
            border: 'none',
            background: 'transparent',
            color: 'var(--ink-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </motion.button>
      </div>
    </div>
  );
}

function AnimatedStrengthMeter({ password }) {
  const check = checkPasswordStrength(password);
  const meta =
    check.score <= 1
      ? { label: 'Lemah', color: '#C53030', tint: 'var(--status-danger-bg)' }
      : check.score === 2
        ? { label: 'Cukup', color: '#C86438', tint: 'var(--accent-terracotta-tint)' }
        : check.score === 3
          ? { label: 'Hampir Kuat', color: '#0D5CC2', tint: 'var(--status-info-bg)' }
          : { label: 'Sangat Kuat', color: '#156156', tint: 'var(--brand-tint)' };

  const rules = [
    [check.rules.length, 'Min. 8 karakter'],
    [check.rules.upper, 'Huruf besar (A-Z)'],
    [check.rules.lower, 'Huruf kecil (a-z)'],
    [check.rules.digit, 'Angka (0-9)'],
  ];

  return (
    <AnimatePresence>
      {password && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={SPRING_GENTLE}
          style={{ overflow: 'hidden' }}
        >
          <div
            style={{
              marginTop: 8,
              padding: '12px 13px',
              borderRadius: 16,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-hairline)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)' }}>Kekuatan Kata Sandi</span>
              <motion.span
                key={meta.label}
                initial={{ scale: 0.88, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={SPRING_SNAPPY}
                style={{
                  padding: '2px 9px',
                  borderRadius: 99,
                  fontSize: 11,
                  fontWeight: 800,
                  background: meta.tint,
                  color: meta.color,
                }}
              >
                {meta.label}
              </motion.span>
            </div>

            {/* 4-segment animated progress bar */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
              {[1, 2, 3, 4].map((seg) => (
                <div key={seg} style={{ height: 5, borderRadius: 99, background: 'var(--bg-tray)', overflow: 'hidden' }}>
                  <motion.div
                    initial={false}
                    animate={{
                      scaleX: check.score >= seg ? 1 : 0,
                      backgroundColor: meta.color,
                    }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    style={{ height: '100%', width: '100%', transformOrigin: 'left center', borderRadius: 99 }}
                  />
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
              {rules.map(([ok, lbl]) => (
                <motion.div
                  key={lbl}
                  animate={{ scale: ok ? [1, 1.04, 1] : 1 }}
                  transition={{ duration: 0.24 }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 11.5,
                    fontWeight: ok ? 700 : 500,
                    color: ok ? 'var(--brand-primary)' : 'var(--ink-muted)',
                  }}
                >
                  <span
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 99,
                      background: ok ? 'var(--brand-primary)' : 'var(--bg-tray)',
                      color: ok ? '#fff' : 'var(--ink-muted)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Check size={10} strokeWidth={3} />
                  </span>
                  <span>{lbl}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function OtpBoxInput({ value, onChange, label = 'Kode Verifikasi 6 Digit', onPasteToast }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  const setFromString = (raw) => {
    const clean = String(raw || '').replace(/\D/g, '').slice(0, 6);
    onChange(clean);
    const focusIdx = Math.min(clean.length, 5);
    refs.current[focusIdx]?.focus();
  };

  const handlePasteBtn = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      setFromString(txt);
      onPasteToast?.('Kode OTP ditempel dari clipboard.', 'info');
    } catch {
      onPasteToast?.('Tekan Ctrl+V langsung pada kotak OTP.', 'info');
    }
  };

  return (
    <div className="field-group" style={{ gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <label className="field-label" style={{ margin: 0 }}>{label}</label>
        <button
          type="button"
          onClick={handlePasteBtn}
          style={{
            border: 'none',
            background: 'transparent',
            color: 'var(--brand-primary)',
            fontSize: 11.5,
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '2px 4px',
          }}
        >
          <Clipboard size={12} /> Tempel Kode
        </button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 8 }}>
        {digits.map((d, idx) => (
          <motion.div
            key={idx}
            animate={{ scale: d ? [1, 1.06, 1] : 1 }}
            transition={SPRING_SNAPPY}
          >
            <input
              ref={(el) => (refs.current[idx] = el)}
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={d}
              aria-label={`Digit OTP ${idx + 1}`}
              onPaste={(e) => {
                e.preventDefault();
                setFromString(e.clipboardData.getData('text'));
              }}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '');
                if (val.length > 1) {
                  setFromString(val);
                  return;
                }
                const arr = [...digits];
                arr[idx] = val;
                onChange(arr.join(''));
                if (val && idx < 5) refs.current[idx + 1]?.focus();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
                  refs.current[idx - 1]?.focus();
                }
              }}
              style={{
                width: '100%',
                height: 52,
                textAlign: 'center',
                fontSize: 21,
                fontWeight: 800,
                fontFamily: 'var(--font-display)',
                borderRadius: 15,
                border: d ? '2px solid var(--brand-primary)' : '1.5px solid var(--border-strong)',
                background: d ? '#F4FBF9' : '#FFFFFF',
                color: 'var(--ink-primary)',
                boxShadow: d ? '0 6px 16px -8px rgba(21,97,86,0.35)' : 'var(--shadow-xs)',
                transition: 'border-color 150ms ease, background-color 150ms ease',
              }}
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function SpringSwitch({ checked, onChange, label, description }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        width: '100%',
        border: '1px solid var(--border-hairline)',
        borderRadius: 16,
        padding: '12px 14px',
        background: checked ? '#F6FBF9' : 'var(--bg-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        textAlign: 'left',
        cursor: 'pointer',
        transition: 'background-color 180ms ease, border-color 180ms ease',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink-primary)' }}>{label}</div>
        {description && <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>{description}</div>}
      </div>
      <div
        style={{
          width: 46,
          height: 26,
          borderRadius: 99,
          padding: 3,
          background: checked ? 'var(--brand-primary)' : 'var(--bg-tray)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: checked ? 'flex-end' : 'flex-start',
          flexShrink: 0,
          transition: 'background-color 200ms ease',
        }}
      >
        <motion.span
          layout
          transition={SPRING_SNAPPY}
          style={{
            width: 20,
            height: 20,
            borderRadius: 99,
            background: '#FFFFFF',
            boxShadow: '0 2px 6px rgba(17,24,28,0.2)',
          }}
        />
      </div>
    </button>
  );
}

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
              onChange={({ lat, lng, address, district }) =>
                setForm((prev) => ({
                  ...prev,
                  lat,
                  lng,
                  fullAddress: address || prev.fullAddress,
                  district: district || prev.district,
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
  const [confirmPassword, setConfirmPassword] = useState('');
  const [setPassOtp, setSetPassOtp] = useState('');
  const [passOtpCooldown, setPassOtpCooldown] = useState(0);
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
  const [disable2faCooldown, setDisable2faCooldown] = useState(0);

  // Change Email state
  const [newEmail, setNewEmail] = useState('');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState('');
  const [emailCooldown, setEmailCooldown] = useState(0);
  const [emailSubmitting, setEmailSubmitting] = useState(false);

  // Sessions state
  const [sessions, setSessions] = useState([]);

  // Deactivate state
  const [deactPassword, setDeactPassword] = useState('');
  const [deactConfirm, setDeactConfirm] = useState('');

  useEffect(() => {
    if (emailCooldown <= 0 && passOtpCooldown <= 0 && disable2faCooldown <= 0) return undefined;
    const t = setTimeout(() => {
      if (emailCooldown > 0) setEmailCooldown((c) => c - 1);
      if (passOtpCooldown > 0) setPassOtpCooldown((c) => c - 1);
      if (disable2faCooldown > 0) setDisable2faCooldown((c) => c - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [emailCooldown, passOtpCooldown, disable2faCooldown]);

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
  const passwordsMatch = Boolean(confirmPassword) && newPassword === confirmPassword;
  const securityChecks = [
    { ok: Boolean(user?.emailVerifiedAt || user?.email), label: 'Email Terverifikasi' },
    { ok: Boolean(user?.hasPassword), label: 'Kata Sandi Aktif' },
    { ok: Boolean(user?.twoFactor?.enabled), label: 'Verifikasi 2FA' },
  ];
  const securityPct = Math.round((securityChecks.filter((c) => c.ok).length / securityChecks.length) * 100);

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
    if (confirmPassword !== newPassword) {
      showToast('Konfirmasi kata sandi baru belum cocok.', 'error');
      return;
    }
    if (!user?.hasPassword && setPassOtp.length !== 6) {
      showToast('Masukkan 6 digit kode OTP dari email Anda.', 'error');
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
      setConfirmPassword('');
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
    if (passOtpCooldown > 0) return;
    try {
      const res = await api.post('/api/auth/request-set-password-otp', {});
      setPassOtpCooldown(60);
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
    if (disable2faCooldown > 0) return;
    try {
      const res = await api.post('/api/auth/2fa/disable/request-otp', {});
      setDisable2faCooldown(60);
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
    e?.preventDefault();
    if (!newEmail.trim()) return;
    setEmailSubmitting(true);
    try {
      const res = await api.post('/api/auth/change-email/request', { newEmail: newEmail.trim() });
      setEmailOtpSent(true);
      setEmailCooldown(60);
      showToast(res.pesan);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setEmailSubmitting(false);
    }
  };

  const confirmEmailChange = async (e) => {
    e.preventDefault();
    if (emailOtp.length !== 6) {
      showToast('Masukkan lengkap 6 digit kode OTP verifikasi.', 'error');
      return;
    }
    setEmailSubmitting(true);
    try {
      const res = await api.post('/api/auth/change-email/confirm', { newEmail: newEmail.trim(), code: emailOtp });
      await refreshUser();
      setEmailOtpSent(false);
      setNewEmail('');
      setEmailOtp('');
      setActiveSheet(null);
      showToast(res.pesan);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setEmailSubmitting(false);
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

        {/* Animated Security Health Bar Card */}
        <AnimatedCard className="surface-card-sm card-glow" style={{ padding: '15px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 11,
                  background: securityPct === 100 ? 'var(--brand-tint)' : 'var(--status-info-bg)',
                  color: securityPct === 100 ? 'var(--brand-primary)' : 'var(--status-info)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ShieldCheck size={18} />
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>Perlindungan Akun · {securityPct}%</div>
                <div style={{ fontSize: 11.8, color: 'var(--ink-muted)' }}>
                  {securityPct === 100
                    ? 'Semua lapisan keamanan utama telah aktif.'
                    : 'Aktifkan 2FA & kata sandi kuat untuk keamanan maksimal.'}
                </div>
              </div>
            </div>
            {!user?.twoFactor?.enabled && (
              <SpringButton className="btn btn-soft btn-sm" onClick={() => setActiveSheet('2fa')}>
                <Sparkles size={13} /> Aktifkan 2FA
              </SpringButton>
            )}
          </div>
          <div style={{ height: 6, borderRadius: 99, background: 'var(--bg-tray)', overflow: 'hidden' }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${securityPct}%` }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              style={{
                height: '100%',
                borderRadius: 99,
                background: securityPct === 100 ? 'var(--brand-primary)' : 'linear-gradient(90deg, #156156 0%, #0D5CC2 100%)',
              }}
            />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {securityChecks.map((item) => (
              <span key={item.label} className={`badge ${item.ok ? 'badge-teal' : 'badge-neutral'}`} style={{ fontSize: 11 }}>
                {item.ok ? '✓' : '○'} {item.label}
              </span>
            ))}
          </div>
        </AnimatedCard>

        {/* Account & Laundry Preferences Group */}
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 8, paddingLeft: 4 }}>
            AKUN & PREFERENSI
          </div>
          <div className="ios-grouped-list">
            <motion.button whileTap={{ scale: 0.99 }} type="button" className="ios-grouped-row" onClick={() => setActiveSheet('profile')}>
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
            </motion.button>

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
        </div>

        {/* Security Center Group */}
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 8, paddingLeft: 4 }}>
            PUSAT KEAMANAN & AKSES
          </div>
          <div className="ios-grouped-list">
            <motion.button whileTap={{ scale: 0.99 }} type="button" className="ios-grouped-row" onClick={() => setActiveSheet('2fa')}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 13, minWidth: 0 }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: user?.twoFactor?.enabled ? 'var(--brand-tint)' : 'var(--bg-tray)', color: user?.twoFactor?.enabled ? 'var(--brand-primary)' : 'var(--ink-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <ShieldCheck size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>Verifikasi 2 Langkah (2FA)</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                    {user?.twoFactor?.enabled
                      ? `Aktif via ${user.twoFactor.method === 'totp' ? 'Aplikasi Authenticator' : 'OTP Email'}`
                      : 'Tambahkan lapisan perlindungan saat masuk akun'}
                  </div>
                </div>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <span className={`badge ${user?.twoFactor?.enabled ? 'badge-success' : 'badge-neutral'}`} style={{ fontSize: 11 }}>
                  {user?.twoFactor?.enabled ? 'Aktif' : 'Nonaktif'}
                </span>
                <ChevronRight size={17} color="var(--ink-muted)" />
              </div>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.99 }}
              type="button"
              className="ios-grouped-row"
              onClick={() => {
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
                setSetPassOtp('');
                setActiveSheet('security');
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 13, minWidth: 0 }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--status-info-bg)', color: 'var(--status-info)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <KeyRound size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>{user?.hasPassword ? 'Ubah Kata Sandi' : 'Buat Kata Sandi Akun'}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>Perbarui sandi & keluarkan perangkat lain otomatis</div>
                </div>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <span className={`badge ${user?.hasPassword ? 'badge-teal' : 'badge-warn'}`} style={{ fontSize: 11 }}>
                  {user?.hasPassword ? 'Terpasang' : 'Belum ada'}
                </span>
                <ChevronRight size={17} color="var(--ink-muted)" />
              </div>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.99 }}
              type="button"
              className="ios-grouped-row"
              onClick={() => {
                setEmailOtpSent(false);
                setNewEmail('');
                setEmailOtp('');
                setActiveSheet('email');
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 13, minWidth: 0 }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--brand-tint)', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Mail size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>Ganti Alamat Email</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {user?.email}
                  </div>
                </div>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <span className="badge badge-teal" style={{ fontSize: 11 }}>OTP</span>
                <ChevronRight size={17} color="var(--ink-muted)" />
              </div>
            </motion.button>

            <motion.button whileTap={{ scale: 0.99 }} type="button" className="ios-grouped-row" onClick={() => setActiveSheet('sessions')}>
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
            </motion.button>

            {user?.role !== 'superadmin' && (
              <motion.button whileTap={{ scale: 0.99 }} type="button" className="ios-grouped-row" onClick={() => setActiveSheet('deactivate')}>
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
              </motion.button>
            )}

            <motion.button
              whileTap={{ scale: 0.99 }}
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
            </motion.button>
          </div>
        </div>

        {/* Sheet 1: Edit Profile */}
        <BottomSheetModal
          open={activeSheet === 'profile'}
          onClose={() => setActiveSheet(null)}
          title="Edit Data Diri"
          subtitle="Identitas ini digunakan pada struk digital dan kontak kurir antar-jemput."
        >
          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <SecurityHeroBanner
              icon={User}
              title={user?.name || 'Profil Anda'}
              subtitle="Pastikan nomor WhatsApp aktif agar kurir mudah menghubungi saat penjemputan."
            />
            <div className="field-group">
              <label className="field-label">Nama Lengkap</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <User size={16} color="var(--ink-muted)" style={{ position: 'absolute', left: 14, pointerEvents: 'none' }} />
                <input className="field-input" style={{ paddingLeft: 42 }} required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Nomor WhatsApp / HP</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Phone size={16} color="var(--ink-muted)" style={{ position: 'absolute', left: 14, pointerEvents: 'none' }} />
                <input className="field-input" style={{ paddingLeft: 42 }} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0812xxxxxxxx" />
              </div>
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={saving} style={{ marginTop: 4 }}>
              <Check size={16} /> {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </SpringButton>
          </form>
        </BottomSheetModal>

        {/* Sheet 2: Preferences */}
        <BottomSheetModal
          open={activeSheet === 'prefs'}
          onClose={() => setActiveSheet(null)}
          title="Preferensi Parfum & Notifikasi"
          subtitle="Atur aroma khas cucian dan info pemberitahuan favorit Anda."
        >
          <form onSubmit={handleSavePrefs} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            <div className="field-group">
              <label className="field-label">Pilih Aroma Parfum Favorit</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                {SCENT_OPTIONS.map((opt) => {
                  const selected = scent === opt.name;
                  return (
                    <motion.button
                      key={opt.name}
                      type="button"
                      whileHover={{ y: -1.5 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => setScent(opt.name)}
                      style={{
                        padding: '11px 12px',
                        borderRadius: 15,
                        border: selected ? '2px solid var(--brand-primary)' : '1px solid var(--border-hairline)',
                        background: selected ? '#F3FAF8' : 'var(--bg-subtle)',
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--ink-primary)' }}>{opt.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{opt.tag}</div>
                      </div>
                      {selected && (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={SPRING_SNAPPY}
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 99,
                            background: 'var(--brand-primary)',
                            color: '#fff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Check size={12} strokeWidth={3} />
                        </motion.span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <SpringSwitch
                checked={orderNotif}
                onChange={setOrderNotif}
                label="Notifikasi Status Cucian"
                description="Kabari saat kurir menjemput, dicuci, hingga siap antar"
              />
              <SpringSwitch
                checked={promoNotif}
                onChange={setPromoNotif}
                label="Info Voucher & Promo Musiman"
                description="Dapatkan potongan diskon eksklusif member LaundryKu"
              />
            </div>

            <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={saving}>
              <Check size={16} /> {saving ? 'Menyimpan...' : 'Simpan Preferensi'}
            </SpringButton>
          </form>
        </BottomSheetModal>

        {/* Sheet 3: Modern Animated Change / Create Password */}
        <BottomSheetModal
          open={activeSheet === 'security'}
          onClose={() => setActiveSheet(null)}
          title={user?.hasPassword ? 'Ubah Kata Sandi' : 'Buat Kata Sandi Baru'}
          subtitle="Gunakan kombinasi unik agar akun LaundryKu tetap aman di semua perangkat."
        >
          <form onSubmit={handleSavePassword} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            <SecurityHeroBanner
              icon={KeyRound}
              tone="sapphire"
              title={user?.hasPassword ? 'Perlindungan Sesi Otomatis' : 'Verifikasi Akun Google'}
              subtitle={
                user?.hasPassword
                  ? 'Demi keamanan, seluruh sesi di perangkat lain akan otomatis keluar setelah kata sandi diperbarui.'
                  : `Kirim kode 6 digit ke ${user?.email} untuk memasang kata sandi baru pada akun Google Anda.`
              }
            />

            {user?.hasPassword ? (
              <ModernPasswordInput
                label="Kata Sandi Saat Ini"
                icon={Lock}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi saat ini"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            ) : (
              <div
                style={{
                  padding: 14,
                  borderRadius: 18,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-hairline)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                    OTP dikirim ke <strong>{user?.email}</strong>
                  </div>
                  <SpringButton
                    type="button"
                    className="btn btn-soft btn-sm"
                    disabled={passOtpCooldown > 0}
                    onClick={requestSetPasswordOtp}
                  >
                    <RefreshCw size={13} /> {passOtpCooldown > 0 ? `Kirim ulang (${passOtpCooldown}s)` : 'Kirim Kode OTP'}
                  </SpringButton>
                </div>
                <OtpBoxInput value={setPassOtp} onChange={setSetPassOtp} onPasteToast={showToast} />
              </div>
            )}

            <div>
              <ModernPasswordInput
                label="Kata Sandi Baru"
                icon={KeyRound}
                autoComplete="new-password"
                placeholder="Buat kata sandi baru yang kuat"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <AnimatedStrengthMeter password={newPassword} />
            </div>

            <div>
              <ModernPasswordInput
                label="Konfirmasi Kata Sandi Baru"
                icon={ShieldCheck}
                autoComplete="new-password"
                placeholder="Ulangi kata sandi baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={Boolean(confirmPassword) && !passwordsMatch}
              />
              <AnimatePresence>
                {confirmPassword && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={SPRING_SNAPPY}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      marginTop: 7,
                      fontSize: 12,
                      fontWeight: 700,
                      color: passwordsMatch ? 'var(--brand-primary)' : 'var(--status-danger)',
                    }}
                  >
                    {passwordsMatch ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    {passwordsMatch ? 'Kata sandi baru sudah cocok' : 'Konfirmasi kata sandi belum sama'}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <SpringButton
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={saving || !pwCheck.valid || !passwordsMatch}
              style={{ marginTop: 2 }}
            >
              <ShieldCheck size={16} /> {saving ? 'Memperbarui Keamanan...' : 'Simpan Kata Sandi Baru'}
            </SpringButton>
          </form>
        </BottomSheetModal>

        {/* Sheet 4: Modern Animated 2FA Center */}
        <BottomSheetModal
          open={activeSheet === '2fa'}
          onClose={() => {
            setActiveSheet(null);
            setTotpSetup(null);
          }}
          title="Verifikasi 2 Langkah (2FA)"
          subtitle="Lapisan keamanan ekstra dengan kode 6 digit saat login baru."
        >
          <AnimatePresence mode="wait">
            {user?.twoFactor?.enabled ? (
              <motion.form
                key="2fa-enabled"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={SPRING_GENTLE}
                onSubmit={disable2FA}
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <SecurityHeroBanner
                  icon={ShieldCheck}
                  title={`2FA Aktif (${user.twoFactor.method === 'totp' ? 'Aplikasi Authenticator' : 'OTP Email'})`}
                  subtitle="Akun Anda terlindungi. Setiap masuk di perangkat baru membutuhkan kode verifikasi 6 digit."
                />
                {user.hasPassword ? (
                  <ModernPasswordInput
                    label="Konfirmasi Kata Sandi Saat Ini"
                    placeholder="Masukkan kata sandi Anda"
                    value={disablePw}
                    onChange={(e) => setDisablePw(e.target.value)}
                  />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {user.twoFactor.method !== 'totp' && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>Kirim OTP konfirmasi ke email</span>
                        <SpringButton
                          type="button"
                          className="btn btn-soft btn-sm"
                          disabled={disable2faCooldown > 0}
                          onClick={requestDisable2FAOtp}
                        >
                          {disable2faCooldown > 0 ? `Ulang (${disable2faCooldown}s)` : 'Kirim OTP'}
                        </SpringButton>
                      </div>
                    )}
                    <OtpBoxInput
                      label={user.twoFactor.method === 'totp' ? 'Kode 6 Digit Authenticator' : 'Kode 6 Digit OTP Email'}
                      value={disable2faCode}
                      onChange={setDisable2faCode}
                      onPasteToast={showToast}
                    />
                  </div>
                )}
                <SpringButton type="submit" className="btn btn-danger btn-block btn-lg">
                  Nonaktifkan 2FA
                </SpringButton>
              </motion.form>
            ) : totpSetup ? (
              <motion.form
                key="2fa-totp-setup"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={SPRING_GENTLE}
                onSubmit={enableTotp}
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 10,
                    padding: 18,
                    borderRadius: 20,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={SPRING_SNAPPY}
                    style={{ padding: 12, background: '#fff', borderRadius: 18, boxShadow: 'var(--shadow-card)' }}
                  >
                    <QRCodeSVG value={totpSetup.otpauthUrl} size={168} />
                  </motion.div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', textAlign: 'center', lineHeight: 1.45 }}>
                    Pindai QR lewat <strong>Google Authenticator</strong> / <strong>Authy</strong>, atau salin kode rahasia:
                  </div>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    style={{ fontFamily: 'monospace', letterSpacing: '0.06em' }}
                    onClick={() => {
                      navigator.clipboard?.writeText(totpSetup.secret).catch(() => {});
                      showToast('Kode rahasia Authenticator disalin.');
                    }}
                  >
                    <Copy size={13} /> {totpSetup.secret}
                  </button>
                </div>

                <OtpBoxInput
                  label="Masukkan 6 Digit dari Aplikasi Authenticator"
                  value={totpCode}
                  onChange={setTotpCode}
                  onPasteToast={showToast}
                />

                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setTotpSetup(null)}>
                    <ArrowLeft size={15} /> Kembali
                  </button>
                  <SpringButton type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={totpCode.length !== 6}>
                    Aktifkan Authenticator
                  </SpringButton>
                </div>
              </motion.form>
            ) : (
              <motion.div
                key="2fa-choose"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={SPRING_GENTLE}
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <SecurityHeroBanner
                  icon={Shield}
                  title="Pilih Metode Verifikasi 2 Langkah"
                  subtitle="Lindungi akun Anda agar tidak bisa diakses meski orang lain mengetahui kata sandi."
                />

                <motion.button
                  type="button"
                  whileHover={{ y: -2, borderColor: 'var(--brand-primary)' }}
                  whileTap={{ scale: 0.985 }}
                  transition={SPRING_SNAPPY}
                  onClick={startTotpSetup}
                  className="surface-card-sm"
                  style={{
                    padding: 15,
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    border: '1.5px solid var(--brand-border)',
                    background: '#F6FBF9',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 14, background: 'var(--brand-primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <QrCode size={20} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 14.5 }}>Aplikasi Authenticator (TOTP)</strong>
                        <span className="badge badge-teal" style={{ fontSize: 10.5 }}>Direkomendasikan</span>
                      </div>
                      <div style={{ fontSize: 12.2, color: 'var(--ink-secondary)', marginTop: 2 }}>
                        Instan tanpa menunggu email via Google Authenticator / Authy
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={17} color="var(--brand-primary)" />
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.985 }}
                  transition={SPRING_SNAPPY}
                  onClick={enableEmail2FA}
                  className="surface-card-sm"
                  style={{
                    padding: 15,
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 14, background: 'var(--status-info-bg)', color: 'var(--status-info)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Mail size={20} />
                    </div>
                    <div>
                      <strong style={{ fontSize: 14.5 }}>OTP Email Setiap Masuk</strong>
                      <div style={{ fontSize: 12.2, color: 'var(--ink-secondary)', marginTop: 2 }}>
                        Kode 6 digit otomatis dikirim ke {user?.email}
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={17} color="var(--ink-muted)" />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </BottomSheetModal>

        {/* Sheet 5: Modern 2-Step Animated Change Email */}
        <BottomSheetModal
          open={activeSheet === 'email'}
          onClose={() => {
            setActiveSheet(null);
            setEmailOtpSent(false);
          }}
          title="Ganti Alamat Email"
          subtitle="Alamat email baru wajib diverifikasi dengan kode OTP 6 digit."
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Animated 2-Step Indicator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 99,
                    background: 'var(--brand-primary)',
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {emailOtpSent ? <Check size={13} strokeWidth={3} /> : '1'}
                </span>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-primary)' }}>Email Baru</span>
              </div>
              <div style={{ flex: 1, height: 3, borderRadius: 99, background: 'var(--bg-tray)', overflow: 'hidden' }}>
                <motion.div
                  initial={false}
                  animate={{ width: emailOtpSent ? '100%' : '20%' }}
                  transition={SPRING_GENTLE}
                  style={{ height: '100%', background: 'var(--brand-primary)', borderRadius: 99 }}
                />
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 99,
                    background: emailOtpSent ? 'var(--brand-primary)' : 'var(--bg-tray)',
                    color: emailOtpSent ? '#fff' : 'var(--ink-muted)',
                    fontSize: 12,
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'background-color 200ms ease, color 200ms ease',
                  }}
                >
                  2
                </span>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: emailOtpSent ? 'var(--ink-primary)' : 'var(--ink-muted)' }}>
                  Verifikasi OTP
                </span>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {!emailOtpSent ? (
                <motion.form
                  key="email-step-1"
                  initial={{ opacity: 0, x: -18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={SPRING_GENTLE}
                  onSubmit={requestEmailChange}
                  style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
                >
                  {/* Current Email Pill Card */}
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: 16,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-hairline)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <div style={{ width: 34, height: 34, borderRadius: 11, background: '#fff', color: 'var(--ink-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: 'var(--shadow-xs)' }}>
                        <Mail size={16} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          Email Saat Ini
                        </div>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {user?.email}
                        </div>
                      </div>
                    </div>
                    <span className="badge badge-teal" style={{ fontSize: 10.5 }}>Aktif</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'center', margin: '-6px 0' }}>
                    <motion.div
                      animate={{ y: [0, 3, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 99,
                        background: 'var(--brand-tint)',
                        color: 'var(--brand-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ArrowDown size={14} />
                    </motion.div>
                  </div>

                  <div className="field-group">
                    <label className="field-label">Alamat Email Baru</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <Mail size={16} color="var(--brand-primary)" style={{ position: 'absolute', left: 14, pointerEvents: 'none' }} />
                      <input
                        type="email"
                        className="field-input"
                        style={{ paddingLeft: 42 }}
                        required
                        placeholder="nama.baru@gmail.com"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                      />
                    </div>
                  </div>

                  <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={emailSubmitting || !newEmail.trim()}>
                    {emailSubmitting ? 'Mengirim Kode...' : 'Kirim Kode Verifikasi'} <ArrowRight size={16} />
                  </SpringButton>
                </motion.form>
              ) : (
                <motion.form
                  key="email-step-2"
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 18 }}
                  transition={SPRING_GENTLE}
                  onSubmit={confirmEmailChange}
                  style={{ display: 'flex', flexDirection: 'column', gap: 15 }}
                >
                  <SecurityHeroBanner
                    icon={Mail}
                    title="Kode OTP Terkirim!"
                    subtitle={`Periksa kotak masuk atau spam pada ${newEmail}, lalu masukkan 6 digit verifikasi di bawah.`}
                  />

                  <OtpBoxInput
                    label="Kode OTP 6 Digit"
                    value={emailOtp}
                    onChange={setEmailOtp}
                    onPasteToast={showToast}
                  />

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12.5 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setEmailOtpSent(false);
                        setEmailOtp('');
                      }}
                      style={{ border: 'none', background: 'transparent', color: 'var(--ink-secondary)', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, padding: 0 }}
                    >
                      <ArrowLeft size={13} /> Ubah Email Tujuan
                    </button>
                    <button
                      type="button"
                      disabled={emailCooldown > 0 || emailSubmitting}
                      onClick={() => requestEmailChange()}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: emailCooldown > 0 ? 'var(--ink-muted)' : 'var(--brand-primary)',
                        fontWeight: 700,
                        cursor: emailCooldown > 0 ? 'not-allowed' : 'pointer',
                        padding: 0,
                      }}
                    >
                      {emailCooldown > 0 ? `Kirim ulang (${emailCooldown}s)` : 'Kirim Ulang Kode'}
                    </button>
                  </div>

                  <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={emailSubmitting || emailOtp.length !== 6}>
                    <CheckCircle2 size={16} /> {emailSubmitting ? 'Memverifikasi...' : 'Konfirmasi Email Baru'}
                  </SpringButton>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </BottomSheetModal>

        {/* Sheet 6: Active Sessions */}
        <BottomSheetModal
          open={activeSheet === 'sessions'}
          onClose={() => setActiveSheet(null)}
          title="Perangkat & Riwayat Login"
          subtitle="Pantau seluruh perangkat yang pernah masuk ke akun Anda."
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <SpringButton className="btn btn-terracotta btn-block" onClick={handleLogoutAllOthers}>
              <LogOut size={15} /> Keluar dari Semua Perangkat Lain
            </SpringButton>
            {sessions.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--ink-muted)', textAlign: 'center', padding: 16 }}>Belum ada riwayat sesi.</div>
            ) : (
              sessions.map((s, idx) => {
                const isMobile = /android|iphone|ios|mobile/i.test(`${s.platform} ${s.deviceName}`);
                const DevIcon = isMobile ? Smartphone : Monitor;
                return (
                  <motion.div
                    key={s._id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(idx * 0.04, 0.2), ...SPRING_GENTLE }}
                    className="surface-card-sm"
                    style={{ padding: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 11, background: s.isCurrentVersion ? 'var(--brand-tint)' : 'var(--bg-subtle)', color: s.isCurrentVersion ? 'var(--brand-primary)' : 'var(--ink-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <DevIcon size={17} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {s.deviceName} ({s.platform})
                        </div>
                        <div style={{ fontSize: 11.8, color: 'var(--ink-muted)' }}>
                          {formatDateTime(s.createdAt)} · IP {s.ipAddress || '-'}
                        </div>
                      </div>
                    </div>
                    <span className={`badge ${s.isCurrentVersion ? 'badge-success' : 'badge-neutral'}`} style={{ flexShrink: 0 }}>
                      {s.isCurrentVersion ? 'Aktif' : 'Keluar'}
                    </span>
                  </motion.div>
                );
              })
            )}
          </div>
        </BottomSheetModal>

        {/* Sheet 7: Deactivate Account */}
        <BottomSheetModal
          open={activeSheet === 'deactivate'}
          onClose={() => setActiveSheet(null)}
          title="Nonaktifkan Akun"
          subtitle="Tindakan sensitif — akses masuk akan ditutup sementara."
        >
          <form onSubmit={handleDeactivate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <SecurityHeroBanner
              icon={AlertTriangle}
              tone="danger"
              title="Akun Akan Langsung Keluar"
              subtitle="Seluruh sesi perangkat dihentikan dan akun tidak dapat digunakan login sampai diaktifkan kembali oleh admin outlet."
            />
            {user?.hasPassword ? (
              <ModernPasswordInput
                label="Masukkan Kata Sandi untuk Konfirmasi"
                placeholder="Kata sandi akun Anda"
                value={deactPassword}
                onChange={(e) => setDeactPassword(e.target.value)}
              />
            ) : (
              <div className="field-group">
                <label className="field-label">Ketik NONAKTIFKAN untuk Konfirmasi</label>
                <input className="field-input" required placeholder="NONAKTIFKAN" value={deactConfirm} onChange={(e) => setDeactConfirm(e.target.value)} />
              </div>
            )}
            <SpringButton type="submit" className="btn btn-danger btn-block btn-lg">
              Nonaktifkan Akun Saya
            </SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}
