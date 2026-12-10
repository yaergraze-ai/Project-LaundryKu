import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Clipboard, KeyRound, MailCheck, ShieldCheck } from 'lucide-react';
import { BrandMark, PageTransition, SpringButton } from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { roleHomePath, checkPasswordStrength } from '../../lib/format.js';

function PasswordStrengthHints({ password }) {
  if (!password) return null;
  const { rules } = checkPasswordStrength(password);
  const items = [
    [rules.length, 'Min. 8 karakter'],
    [rules.upper, 'Huruf besar'],
    [rules.lower, 'Huruf kecil'],
    [rules.digit, 'Angka'],
  ];
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
      {items.map(([ok, label]) => (
        <span
          key={label}
          style={{
            fontSize: 11,
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: 99,
            background: ok ? 'var(--brand-tint)' : 'var(--bg-subtle)',
            color: ok ? 'var(--brand-primary)' : 'var(--ink-muted)',
          }}
        >
          {ok ? '✓' : '·'} {label}
        </span>
      ))}
    </div>
  );
}

/* FigCraft Page 08 Desktop Editorial Split-Card + Page 05 Mobile 1-Viewport Card */
function AuthSplitLayout({ title, subtitle, children }) {
  return (
    <PageTransition standalone>
      <div className="split-auth">
        <div className="split-auth-inner">
          {/* Left Rounded Editorial Photo Card (Desktop >= 900px, FigCraft Page 08) */}
          <div
            className="auth-editorial-panel"
            style={{
              position: 'relative',
              borderRadius: 30,
              overflow: 'hidden',
              minHeight: 590,
              background: '#222825',
              boxShadow: 'var(--shadow-float)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: 32,
            }}
          >
            <img
              src="/images/hero-linen-atelier.jpg"
              alt="LaundryKu Editorial"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, rgba(15,22,20,0.16) 0%, rgba(15,22,20,0.08) 32%, rgba(15,22,20,0.66) 64%, rgba(15,22,20,0.92) 100%)',
              }}
            />
            <div style={{ position: 'relative', zIndex: 1 }}>
              <Link to="/">
                <BrandMark size={38} light />
              </Link>
            </div>
            <div style={{ position: 'relative', zIndex: 1, color: '#fff' }}>
              <h2 className="font-display" style={{ margin: '0 0 10px', fontSize: 32, lineHeight: 1.15, color: '#fff', fontWeight: 800 }}>
                Pakaian rapi, dijemput tepat waktu.
              </h2>
              <p style={{ margin: '0 0 16px', fontSize: 14, color: 'rgba(255,255,255,0.84)', lineHeight: 1.55 }}>
                Jadwalkan penjemputan kurir, bayar praktis lewat QRIS atau transfer bank, dan pantau setiap tahap cucian.
              </p>
              <span
                style={{
                  display: 'inline-block',
                  padding: '6px 13px',
                  borderRadius: 99,
                  background: 'rgba(255,255,255,0.16)',
                  backdropFilter: 'blur(12px)',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                Dilindungi Verifikasi 2 Langkah
              </span>
            </div>
          </div>

          {/* Right Elevated Pure White Card */}
          <div style={{ width: '100%', maxWidth: 440, margin: '0 auto' }}>
            <div className="auth-mobile-header" style={{ textAlign: 'center', marginBottom: 18 }}>
              <Link to="/" style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: 10 }}>
                <BrandMark size={52} showWordmark={false} />
              </Link>
            </div>
            <div className="surface-card" style={{ padding: 'clamp(22px, 4vw, 34px)' }}>
              <div style={{ marginBottom: 20 }}>
                <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 26px)', fontWeight: 800 }}>{title}</h1>
                {subtitle && <p style={{ margin: '5px 0 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>{subtitle}</p>}
              </div>
              {children}
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @media (min-width: 901px) {
          .auth-mobile-header { display: none !important; }
        }
      `}</style>
    </PageTransition>
  );
}

let gsiInitialized = false;
let latestGsiCallback = null;

function GoogleSignInSlot({ onCredential }) {
  const containerRef = useRef(null);
  latestGsiCallback = onCredential;
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || !containerRef.current) return;
    let cancelled = false;
    let rendered = false;
    const init = () => {
      if (cancelled || rendered || !window.google?.accounts?.id || !containerRef.current) return;
      rendered = true;
      if (!gsiInitialized) {
        gsiInitialized = true;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (resp) => {
            if (resp?.credential) latestGsiCallback?.(resp.credential);
          },
        });
      }
      containerRef.current.innerHTML = '';
      const btnWidth = Math.min(360, Math.max(240, containerRef.current.clientWidth || 300));
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: btnWidth,
        locale: 'id',
      });
    };
    init();
    const timer = setInterval(() => {
      if (window.google?.accounts?.id) {
        init();
        clearInterval(timer);
      }
    }, 500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [clientId]);

  if (!clientId) return null;
  return (
    <div style={{ marginBottom: 14 }}>
      <div ref={containerRef} style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0 4px', color: 'var(--ink-muted)', fontSize: 12 }}>
        <span style={{ flex: 1, height: 1, background: 'var(--border-hairline)' }} />
        <span>atau email / HP</span>
        <span style={{ flex: 1, height: 1, background: 'var(--border-hairline)' }} />
      </div>
    </div>
  );
}

export function LoginPage() {
  const { applySession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginMode, setLoginMode] = useState('password'); // 'password' | 'otp'
  const [otpStep, setOtpStep] = useState(1);
  const [otpCode, setOtpCode] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpChannelHint, setOtpChannelHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [twoFaChallenge, setTwoFaChallenge] = useState(null);
  const [twoFaCode, setTwoFaCode] = useState('');

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setTimeout(() => setOtpCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  const finishAuth = (token, user, greeting) => {
    applySession(token, user);
    showToast(greeting);
    navigate(roleHomePath(user.role), { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/login', { identifier, password });
      if (res.requires2FA || res.data?.requires2FA) {
        setTwoFaChallenge(res.data);
        showToast(res.pesan || 'Masukkan kode verifikasi 2 langkah.', 'info');
        return;
      }
      finishAuth(res.data.token, res.data.user, `Selamat datang kembali, ${res.data.user.name}!`);
    } catch (err) {
      if (err.status === 403 && err.payload?.needsVerification) {
        showToast('Email Anda belum diverifikasi. Silakan masukkan kode OTP.', 'info');
        navigate('/verifikasi-otp', { state: { email: err.payload?.data?.email || identifier } });
        return;
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    if (!twoFaChallenge) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/verify-2fa', {
        challengeToken: twoFaChallenge.challengeToken,
        code: twoFaCode.trim(),
      });
      finishAuth(res.data.token, res.data.user, `Selamat datang kembali, ${res.data.user.name}!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async (credential) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/google', { idToken: credential });
      if (res.requires2FA || res.data?.requires2FA) {
        setTwoFaChallenge(res.data);
        showToast(res.pesan || 'Masukkan kode verifikasi 2 langkah.', 'info');
        return;
      }
      finishAuth(res.data.token, res.data.user, `Berhasil masuk sebagai ${res.data.user.name}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestLoginOtp = async (e) => {
    e?.preventDefault();
    if (!identifier.trim()) {
      setError('Masukkan email atau nomor HP/WhatsApp yang terdaftar.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/login-otp/request', { identifier: identifier.trim() });
      setOtpStep(2);
      setOtpCooldown(60);
      setOtpChannelHint(res.pesan || 'Kode OTP 6 digit telah dikirim.');
      showToast(res.pesan || 'Kode OTP 6 digit telah dikirim.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();
    if (otpCode.trim().length !== 6) {
      setError('Masukkan 6 digit kode OTP.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/login-otp/verify', {
        identifier: identifier.trim(),
        code: otpCode.trim(),
      });
      if (res.requires2FA || res.data?.requires2FA) {
        setTwoFaChallenge(res.data);
        showToast(res.pesan || 'Masukkan kode verifikasi 2 langkah.', 'info');
        return;
      }
      finishAuth(res.data.token, res.data.user, `Selamat datang kembali, ${res.data.user.name}!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (twoFaChallenge) {
    return (
      <AuthSplitLayout
        title="Verifikasi 2 Langkah"
        subtitle={
          twoFaChallenge.method === 'totp'
            ? 'Masukkan kode 6 digit dari aplikasi Authenticator Anda.'
            : `Masukkan kode 6 digit yang dikirim ke ${twoFaChallenge.email}${twoFaChallenge.hasPhone ? ' dan WhatsApp Anda' : ''}.`
        }
      >
        <form onSubmit={handleVerify2FA} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label className="field-label">Kode Verifikasi 6 Digit</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              className="field-input"
              style={{ textAlign: 'center', fontSize: 22, fontWeight: 800, letterSpacing: '0.35em' }}
              placeholder="000000"
              value={twoFaCode}
              onChange={(e) => setTwoFaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
            />
          </div>
          {error && <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--status-danger)' }}>{error}</div>}
          <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
            {loading ? 'Memeriksa...' : 'Verifikasi & Masuk'}
          </SpringButton>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setTwoFaChallenge(null);
              setTwoFaCode('');
              setError('');
            }}
          >
            Kembali ke halaman masuk
          </button>
        </form>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout title="Selamat datang kembali" subtitle="Masuk untuk memantau pesanan atau buat penjemputan baru.">
      {/* Google Sign-In FIRST matching FigCraft Page 05 & 08 */}
      <GoogleSignInSlot onCredential={handleGoogle} />

      <div
        role="tablist"
        aria-label="Metode masuk"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 6,
          padding: 4,
          borderRadius: 999,
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border-hairline)',
          marginBottom: 14,
        }}
      >
        {[
          ['password', 'Kata Sandi'],
          ['otp', 'Kode OTP (Email / WA)'],
        ].map(([mode, label]) => {
          const active = loginMode === mode;
          return (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setLoginMode(mode);
                setError('');
                setOtpStep(1);
                setOtpCode('');
              }}
              style={{
                border: 'none',
                borderRadius: 999,
                padding: '8px 10px',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                background: active ? '#fff' : 'transparent',
                color: active ? 'var(--brand-primary)' : 'var(--ink-muted)',
                boxShadow: active ? '0 2px 8px rgba(17, 24, 28, 0.08)' : 'none',
                transition: 'all 160ms ease',
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {loginMode === 'password' ? (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label className="field-label" htmlFor="login-id">Email atau Nomor HP</label>
            <input
              id="login-id"
              name="identifier"
              autoComplete="username"
              type="text"
              className="field-input"
              placeholder="aulia.rahma@gmail.com atau 0812..."
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="field-label" htmlFor="login-pass">Kata Sandi</label>
              <Link to="/lupa-sandi" style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand-primary)' }}>
                Lupa sandi?
              </Link>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                id="login-pass"
                name="password"
                autoComplete="current-password"
                type={showPass ? 'text' : 'password'}
                className="field-input"
                style={{
                  paddingRight: 42,
                  borderColor: error ? 'var(--status-danger)' : undefined,
                }}
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--ink-muted)',
                  cursor: 'pointer',
                }}
                aria-label="Tampilkan kata sandi"
              >
                {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {error && <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--status-danger)' }}>{error}</div>}
          </div>

          <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading} style={{ marginTop: 4 }}>
            {loading ? 'Memproses...' : 'Masuk ke LaundryKu'}
          </SpringButton>
        </form>
      ) : otpStep === 1 ? (
        <form onSubmit={handleRequestLoginOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label className="field-label" htmlFor="login-otp-id">Email atau Nomor WhatsApp</label>
            <input
              id="login-otp-id"
              name="identifier"
              autoComplete="username"
              type="text"
              className="field-input"
              placeholder="nama@email.com atau 0812xxxxxxxx"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
            <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
              Kode OTP 6 digit akan dikirim ke Email dan WhatsApp yang terhubung di akun Anda.
            </div>
          </div>
          {error && <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--status-danger)' }}>{error}</div>}
          <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading} style={{ marginTop: 4 }}>
            {loading ? 'Mengirim OTP...' : 'Kirim Kode OTP'}
          </SpringButton>
        </form>
      ) : (
        <form onSubmit={handleVerifyLoginOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {otpChannelHint && (
            <div style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--brand-tint)', color: 'var(--brand-primary)', fontSize: 12.5, fontWeight: 600 }}>
              {otpChannelHint}
            </div>
          )}
          <div className="field-group">
            <label className="field-label" htmlFor="login-otp-code">Kode OTP 6 Digit</label>
            <input
              id="login-otp-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              className="field-input"
              style={{ textAlign: 'center', fontSize: 22, fontWeight: 800, letterSpacing: '0.35em' }}
              placeholder="000000"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
            />
          </div>
          {error && <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--status-danger)' }}>{error}</div>}
          <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
            {loading ? 'Memeriksa...' : 'Verifikasi & Masuk'}
          </SpringButton>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setOtpStep(1);
                setOtpCode('');
                setError('');
              }}
            >
              Ubah email / nomor
            </button>
            <button
              type="button"
              disabled={otpCooldown > 0 || loading}
              onClick={() => handleRequestLoginOtp()}
              style={{
                border: 'none',
                background: 'transparent',
                color: otpCooldown > 0 ? 'var(--ink-muted)' : 'var(--brand-primary)',
                fontWeight: 700,
                cursor: otpCooldown > 0 ? 'not-allowed' : 'pointer',
              }}
            >
              {otpCooldown > 0 ? `Kirim ulang (${otpCooldown}s)` : 'Kirim Ulang OTP'}
            </button>
          </div>
        </form>
      )}

      <div style={{ marginTop: 18, textAlign: 'center', fontSize: 12.5, color: 'var(--ink-muted)' }}>
        Belum punya akun Member?
      </div>
      <Link to="/daftar" style={{ display: 'block', marginTop: 8 }}>
        <SpringButton className="btn btn-soft btn-block">Daftar & Verifikasi OTP</SpringButton>
      </Link>
    </AuthSplitLayout>
  );
}

export function RegisterPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/register', form);
      showToast(res.pesan || 'Kode verifikasi 6 digit telah dikirim ke email dan WhatsApp Anda!');
      navigate('/verifikasi-otp', { state: { email: form.email } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout title="Daftar Akun Member" subtitle="Buat akun dalam 30 detik dan nikmati antar-jemput gratis ≥ Rp50rb.">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        {error && (
          <div style={{ padding: '10px 14px', borderRadius: 12, background: 'var(--status-danger-bg)', color: 'var(--status-danger)', fontSize: 13, fontWeight: 600 }}>
            {error}
          </div>
        )}
        <div className="field-group">
          <label className="field-label">Nama Lengkap</label>
          <input className="field-input" required placeholder="Contoh: Rina Kartika" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="field-group">
          <label className="field-label">Email Aktif</label>
          <input type="email" className="field-input" required placeholder="nama@email.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="field-group">
          <label className="field-label">Nomor WhatsApp / HP</label>
          <input type="tel" className="field-input" required placeholder="0812xxxxxxxx" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div className="field-group">
          <label className="field-label">Kata Sandi (huruf besar, kecil & angka)</label>
          <input type="password" className="field-input" required minLength={8} placeholder="Contoh: SandiKuat2026" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <PasswordStrengthHints password={form.password} />
        </div>
        <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading} style={{ marginTop: 6 }}>
          {loading ? 'Mendaftarkan...' : 'Daftar & Kirim OTP'}
        </SpringButton>
      </form>
      <Link to="/masuk" style={{ display: 'block', marginTop: 12 }}>
        <SpringButton className="btn btn-soft btn-block">Sudah Punya Akun? Masuk</SpringButton>
      </Link>
    </AuthSplitLayout>
  );
}

export function VerifyOtpPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { applySession } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState(location.state?.email || '');
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const refs = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const fillCode = (raw) => {
    const clean = String(raw || '').replace(/\D/g, '').slice(0, 6);
    if (!clean) return;
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < clean.length; i += 1) next[i] = clean[i];
    setDigits(next);
    refs.current[Math.min(clean.length, 5)]?.focus();
  };

  const handlePasteButton = async () => {
    try {
      const text = await navigator.clipboard.readText();
      fillCode(text);
      showToast('Kode OTP berhasil ditempel.', 'info');
    } catch {
      showToast('Tekan Ctrl+V di kotak kode OTP.', 'info');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const code = digits.join('');
    if (code.length !== 6) {
      setError('Masukkan 6 digit kode verifikasi.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/verify-otp', { email, code });
      applySession(res.data.token, res.data.user);
      showToast('Email terverifikasi! Selamat datang di LaundryKu.');
      navigate(roleHomePath(res.data.user.role), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email || cooldown > 0) return;
    try {
      const res = await api.post('/api/auth/resend-otp', { email, purpose: 'register' });
      setCooldown(60);
      showToast(res.pesan || 'Kode OTP baru dikirim ke email dan WhatsApp Anda.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AuthSplitLayout title="Masukkan Kode 6 Digit" subtitle="Periksa kotak masuk email atau WhatsApp terdaftar Anda.">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
        <div style={{ width: 52, height: 52, margin: '0 auto', borderRadius: 16, background: 'var(--brand-tint)', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ShieldCheck size={24} />
        </div>

        {error && (
          <div style={{ padding: '10px 14px', borderRadius: 12, background: 'var(--status-danger-bg)', color: 'var(--status-danger)', fontSize: 13, fontWeight: 600 }}>
            {error}
          </div>
        )}

        <div className="field-group">
          <label className="field-label">Email Terdaftar</label>
          <input type="email" className="field-input" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 8 }}>
          {digits.map((d, idx) => (
            <input
              key={idx}
              ref={(el) => (refs.current[idx] = el)}
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={d}
              onPaste={(e) => {
                e.preventDefault();
                fillCode(e.clipboardData.getData('text'));
              }}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '');
                if (val.length > 1) {
                  fillCode(val);
                  return;
                }
                const next = [...digits];
                next[idx] = val;
                setDigits(next);
                if (val && idx < 5) refs.current[idx + 1]?.focus();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
                  refs.current[idx - 1]?.focus();
                }
              }}
              style={{
                height: 54,
                textAlign: 'center',
                fontSize: 22,
                fontWeight: 800,
                borderRadius: 14,
                border: d ? '1.8px solid var(--brand-primary)' : '1.5px solid var(--border-strong)',
                background: '#fff',
                color: 'var(--ink-primary)',
                minWidth: 0,
              }}
              aria-label={`Digit OTP ${idx + 1}`}
            />
          ))}
        </div>

        <SpringButton type="button" className="btn btn-soft btn-block" onClick={handlePasteButton}>
          <Clipboard size={15} /> Tempel Kode dari Clipboard
        </SpringButton>

        <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
          <MailCheck size={17} />
          {loading ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
        </SpringButton>

        <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--ink-secondary)' }}>
          Belum menerima email?{' '}
          <button
            type="button"
            disabled={cooldown > 0}
            onClick={handleResend}
            style={{
              border: 'none',
              background: 'transparent',
              color: cooldown > 0 ? 'var(--ink-muted)' : 'var(--brand-primary)',
              fontWeight: 700,
              cursor: cooldown > 0 ? 'not-allowed' : 'pointer',
            }}
          >
            {cooldown > 0 ? `Kirim ulang (${cooldown}s)` : 'Kirim Ulang Kode OTP'}
          </button>
        </div>
      </form>
    </AuthSplitLayout>
  );
}

export function ForgotPasswordPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendOtp = async (e) => {
    e?.preventDefault();
    if (!email || cooldown > 0) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/forgot-password', { identifier: email.trim(), email: email.trim() });
      showToast(res.pesan || 'Kode atur ulang kata sandi telah dikirim ke email dan WhatsApp Anda.');
      setCooldown(60);
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const resetPass = async (e) => {
    e.preventDefault();
    if (!checkPasswordStrength(newPassword).valid) {
      setError('Kata sandi baru wajib minimal 8 karakter, huruf besar, huruf kecil, dan angka.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post('/api/auth/reset-password', { identifier: email.trim(), email: email.trim(), code, newPassword });
      showToast('Kata sandi berhasil diperbarui. Silakan masuk.');
      navigate('/masuk');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      title={step === 1 ? 'Atur Ulang Sandi' : 'Buat Kata Sandi Baru'}
      subtitle={step === 1 ? 'Kami kirim kode OTP 6 digit ke Email dan WhatsApp terdaftar Anda.' : 'Masukkan kode OTP dari Email/WhatsApp dan kata sandi baru minimal 8 karakter.'}
    >
      {error && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 12, background: 'var(--status-danger-bg)', color: 'var(--status-danger)', fontSize: 13, fontWeight: 600 }}>
          {error}
        </div>
      )}
      {step === 1 ? (
        <form onSubmit={sendOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label className="field-label">Email atau Nomor WhatsApp</label>
            <input type="text" className="field-input" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com atau 0812xxxxxxxx" />
          </div>
          <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
            {loading ? 'Mengirim...' : 'Kirim Kode Reset'}
          </SpringButton>
        </form>
      ) : (
        <form onSubmit={resetPass} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label className="field-label">Kode OTP Email / WhatsApp</label>
            <input className="field-input" required maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="849201" />
          </div>
          <div className="field-group">
            <label className="field-label">Kata Sandi Baru</label>
            <input type="password" className="field-input" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimal 8 karakter, huruf besar, kecil & angka" />
            <PasswordStrengthHints password={newPassword} />
          </div>
          <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
            <KeyRound size={16} />
            {loading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
          </SpringButton>
          <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--ink-secondary)' }}>
            Belum menerima kode?{' '}
            <button
              type="button"
              disabled={cooldown > 0 || loading}
              onClick={() => sendOtp()}
              style={{
                border: 'none',
                background: 'transparent',
                color: cooldown > 0 ? 'var(--ink-muted)' : 'var(--brand-primary)',
                fontWeight: 700,
                cursor: cooldown > 0 ? 'not-allowed' : 'pointer',
              }}
            >
              {cooldown > 0 ? `Kirim ulang (${cooldown}s)` : 'Kirim Ulang Kode'}
            </button>
          </div>
        </form>
      )}
      <div style={{ marginTop: 16, textAlign: 'center', fontSize: 13.5 }}>
        <Link to="/masuk" style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>
          Kembali ke Masuk
        </Link>
      </div>
    </AuthSplitLayout>
  );
}
