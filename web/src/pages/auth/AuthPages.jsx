import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Clipboard, KeyRound, MailCheck } from 'lucide-react';
import { BrandMark, PageTransition, SpringButton } from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { roleHomePath } from '../../lib/format.js';

function AuthSplitLayout({ title, subtitle, children }) {
  return (
    <PageTransition>
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))',
        }}
      >
        {/* Left Editorial Hero Panel (Hidden on narrow mobile via inline media rule) */}
        <div
          className="auth-hero-pane"
          style={{
            position: 'relative',
            background: '#156156',
            color: '#fff',
            padding: 48,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            overflow: 'hidden',
          }}
        >
          <img
            src="/images/hero-linen-atelier.jpg"
            alt=""
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.28,
            }}
          />
          <div style={{ position: 'relative', zIndex: 1 }}>
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <BrandMark showWordmark={false} />
              <span style={{ fontWeight: 800, fontSize: 19, color: '#fff' }}>LaundryKu</span>
            </Link>
          </div>
          <div style={{ position: 'relative', zIndex: 1, maxWidth: 420 }}>
            <h2 className="font-display" style={{ margin: '0 0 12px', fontSize: 36, lineHeight: 1.15 }}>
              Satu akun untuk pesan, lacak, dan bayar laundry lebih cepat.
            </h2>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.82)', fontSize: 15 }}>
              Sinkron otomatis antara Website dan Aplikasi Android LaundryKu dengan poin loyalitas dan notifikasi real-time.
            </p>
          </div>
          <div style={{ position: 'relative', zIndex: 1, fontSize: 12.5, color: 'rgba(255,255,255,0.72)' }}>
            Jl. Kesambi No. 18, Cirebon · Buka 07:00 – 21:00 WIB
          </div>
        </div>

        {/* Right Form Card */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '28px 20px',
            background: 'var(--bg-canvas)',
          }}
        >
          <div className="surface-card" style={{ width: '100%', maxWidth: 440, padding: 'clamp(22px, 4vw, 34px)' }}>
            <div style={{ marginBottom: 20 }}>
              <Link to="/" className="auth-mobile-brand" style={{ display: 'inline-block', marginBottom: 14 }}>
                <BrandMark size={32} />
              </Link>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em' }}>{title}</h1>
              {subtitle && <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--ink-secondary)' }}>{subtitle}</p>}
            </div>
            {children}
          </div>
        </div>
      </div>
      <style>{`
        @media (max-width: 840px) {
          .auth-hero-pane { display: none !important; }
        }
        @media (min-width: 841px) {
          .auth-mobile-brand { display: none !important; }
        }
      `}</style>
    </PageTransition>
  );
}

function GoogleSignInSlot({ onCredential }) {
  const containerRef = useRef(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || !containerRef.current) return;
    let cancelled = false;
    let initialized = false;
    const init = () => {
      if (cancelled || initialized || !window.google?.accounts?.id || !containerRef.current) return;
      initialized = true;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (resp) => {
          if (resp?.credential) callbackRef.current?.(resp.credential);
        },
      });
      containerRef.current.innerHTML = '';
      const btnWidth = Math.min(340, Math.max(240, containerRef.current.clientWidth || 280));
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
    <div style={{ marginTop: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '14px 0', color: 'var(--ink-muted)', fontSize: 12.5 }}>
        <span style={{ flex: 1, height: 1, background: 'var(--border-hairline)' }} />
        <span>atau lanjutkan dengan</span>
        <span style={{ flex: 1, height: 1, background: 'var(--border-hairline)' }} />
      </div>
      <div ref={containerRef} style={{ display: 'flex', justifyContent: 'center' }} />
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/login', { identifier, password });
      applySession(res.data.token, res.data.user);
      showToast(`Selamat datang kembali, ${res.data.user.name}!`);
      navigate(roleHomePath(res.data.user.role), { replace: true });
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

  const handleGoogle = async (credential) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/google', { idToken: credential });
      applySession(res.data.token, res.data.user);
      showToast(`Berhasil masuk sebagai ${res.data.user.name}`);
      navigate(roleHomePath(res.data.user.role), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout title="Masuk ke LaundryKu" subtitle="Gunakan email atau nomor WhatsApp Anda yang terdaftar.">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && (
          <div style={{ padding: '11px 14px', borderRadius: 12, background: 'var(--status-danger-bg)', color: 'var(--status-danger)', fontSize: 13.5, fontWeight: 600 }}>
            {error}
          </div>
        )}
        <div className="field-group">
          <label className="field-label" htmlFor="login-id">Email atau Nomor HP</label>
          <input
            id="login-id"
            type="text"
            className="field-input"
            placeholder="nama@email.com atau 0812..."
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
        </div>
        <div className="field-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="field-label" htmlFor="login-pass">Kata Sandi</label>
            <Link to="/lupa-sandi" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--brand-primary)' }}>
              Lupa kata sandi?
            </Link>
          </div>
          <div style={{ position: 'relative' }}>
            <input
              id="login-pass"
              type={showPass ? 'text' : 'password'}
              className="field-input"
              style={{ paddingRight: 42 }}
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
        </div>

        <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading} style={{ marginTop: 4 }}>
          {loading ? 'Memproses...' : 'Masuk'}
          <ArrowRight size={16} />
        </SpringButton>
      </form>

      <GoogleSignInSlot onCredential={handleGoogle} />

      <div style={{ marginTop: 20, textAlign: 'center', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
        Belum punya akun?{' '}
        <Link to="/daftar" style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>
          Daftar Gratis
        </Link>
      </div>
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
      await api.post('/api/auth/register', form);
      showToast('Kode verifikasi 6 digit telah dikirim ke email Anda!');
      navigate('/verifikasi-otp', { state: { email: form.email } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout title="Buat Akun Member" subtitle="Daftar dalam 30 detik dan nikmati layanan jemput-antar.">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        {error && (
          <div style={{ padding: '11px 14px', borderRadius: 12, background: 'var(--status-danger-bg)', color: 'var(--status-danger)', fontSize: 13.5, fontWeight: 600 }}>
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
          <label className="field-label">Kata Sandi (min. 8 karakter)</label>
          <input type="password" className="field-input" required minLength={8} placeholder="Minimal 8 karakter" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading} style={{ marginTop: 6 }}>
          {loading ? 'Mendaftarkan...' : 'Daftar & Kirim OTP'}
          <ArrowRight size={16} />
        </SpringButton>
      </form>
      <div style={{ marginTop: 18, textAlign: 'center', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
        Sudah memiliki akun?{' '}
        <Link to="/masuk" style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>
          Masuk di sini
        </Link>
      </div>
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
      showToast('Kode berhasil ditempel.', 'info');
    } catch {
      showToast('Tempel langsung di kotak kode OTP (Ctrl+V).', 'info');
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
      showToast('Verifikasi berhasil! Selamat datang di LaundryKu.');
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
      await api.post('/api/auth/resend-otp', { email, purpose: 'register' });
      setCooldown(45);
      showToast('Kode OTP baru telah dikirim ke email Anda.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AuthSplitLayout title="Verifikasi Email" subtitle="Masukkan 6 digit kode OTP yang kami kirim ke kotak masuk Anda.">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {error && (
          <div style={{ padding: '11px 14px', borderRadius: 12, background: 'var(--status-danger-bg)', color: 'var(--status-danger)', fontSize: 13.5, fontWeight: 600 }}>
            {error}
          </div>
        )}
        <div className="field-group">
          <label className="field-label">Email Terdaftar</label>
          <input type="email" className="field-input" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="field-label">Kode OTP 6 Digit</span>
            <button type="button" className="btn btn-soft btn-sm" onClick={handlePasteButton} style={{ padding: '4px 10px', fontSize: 12 }}>
              <Clipboard size={13} /> Tempel Kode
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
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
                  height: 52,
                  textAlign: 'center',
                  fontSize: 22,
                  fontWeight: 800,
                  borderRadius: 14,
                  border: '1.5px solid var(--border-strong)',
                  background: 'var(--bg-subtle)',
                  color: 'var(--brand-primary)',
                }}
                aria-label={`Digit OTP ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
          <MailCheck size={17} />
          {loading ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
        </SpringButton>

        <div style={{ textAlign: 'center', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
          Tidak menerima kode?{' '}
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
            {cooldown > 0 ? `Kirim ulang (${cooldown}s)` : 'Kirim Ulang OTP'}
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
  const [error, setError] = useState('');

  const sendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/api/auth/forgot-password', { email });
      showToast('Kode atur ulang kata sandi telah dikirim ke email Anda.');
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const resetPass = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/api/auth/reset-password', { email, code, newPassword });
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
      title={step === 1 ? 'Lupa Kata Sandi' : 'Buat Kata Sandi Baru'}
      subtitle={step === 1 ? 'Kami akan mengirim kode OTP 6 digit ke email terdaftar Anda.' : 'Masukkan kode OTP dan kata sandi baru Anda.'}
    >
      {error && (
        <div style={{ marginBottom: 14, padding: '11px 14px', borderRadius: 12, background: 'var(--status-danger-bg)', color: 'var(--status-danger)', fontSize: 13.5, fontWeight: 600 }}>
          {error}
        </div>
      )}
      {step === 1 ? (
        <form onSubmit={sendOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label className="field-label">Email Akun</label>
            <input type="email" className="field-input" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" />
          </div>
          <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
            {loading ? 'Mengirim...' : 'Kirim Kode Reset'}
          </SpringButton>
        </form>
      ) : (
        <form onSubmit={resetPass} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label className="field-label">Kode OTP 6 Digit</label>
            <input className="field-input" required maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="123456" />
          </div>
          <div className="field-group">
            <label className="field-label">Kata Sandi Baru (min. 8 karakter)</label>
            <input type="password" className="field-input" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <SpringButton type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
            <KeyRound size={16} />
            {loading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
          </SpringButton>
        </form>
      )}
      <div style={{ marginTop: 18, textAlign: 'center', fontSize: 13.5 }}>
        <Link to="/masuk" style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>
          Kembali ke Masuk
        </Link>
      </div>
    </AuthSplitLayout>
  );
}
