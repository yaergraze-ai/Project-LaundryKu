import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, CheckCircle2, ShieldCheck, ReceiptText, Truck, Sparkles } from 'lucide-react';
import { PageTransition, SpringButton, AnimatedCard, EASE_SILKY } from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDateTime, formatRupiah, ORDER_STATUS_META, PAYMENT_STATUS_META, roleHomePath } from '../../lib/format.js';

export function TrackOrderPage() {
  const { isAuthenticated, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || '';
  const [ticket, setTicket] = useState(initialCode);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const runTrack = useCallback(async (rawCode) => {
    const clean = String(rawCode || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/api/orders/track/${encodeURIComponent(clean)}`);
      setOrder(res.data);
    } catch (err) {
      setOrder(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const paramCode = searchParams.get('code');
    if (paramCode) {
      setTicket(paramCode);
      runTrack(paramCode);
    }
  }, [searchParams, runTrack]);

  const handleTrack = (e) => {
    e.preventDefault();
    const clean = ticket.trim().toUpperCase();
    if (!clean) return;
    setSearchParams({ code: clean });
    runTrack(clean);
  };

  const stepNum = ORDER_STATUS_META[order?.status]?.step || 1;
  const pct = Math.min(100, Math.round((stepNum / 8) * 100));

  return (
    <PageTransition>
      <div className="container-narrow" style={{ paddingTop: 28, paddingBottom: 48, maxWidth: 680 }}>
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(26px, 3.6vw, 36px)', fontWeight: 800 }}>Lacak Pesanan</h1>
          <p style={{ margin: '6px auto 0', color: 'var(--ink-secondary)', fontSize: 14.5 }}>
            Pantau status cucian secara real-time tanpa perlu login.
          </p>
        </div>

        {/* FigCraft Page 05 Capsule Search Bar */}
        <form onSubmit={handleTrack} className="hero-track-bar" style={{ maxWidth: '100%', marginBottom: 20 }}>
          <Search size={18} color="var(--ink-muted)" style={{ flexShrink: 0 }} />
          <input
            type="text"
            placeholder="LDR-261207-4821"
            value={ticket}
            onChange={(e) => setTicket(e.target.value)}
          />
          <SpringButton type="submit" className="btn btn-primary btn-sm" disabled={loading}>
            {loading ? 'Mencari...' : 'Cek'}
          </SpringButton>
        </form>

        {error && (
          <div className="surface-card-sm" style={{ padding: 18, background: 'var(--status-danger-bg)', color: 'var(--status-danger)', fontWeight: 600 }}>
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          {!order && !error && !loading && (
            <motion.div
              key="track-guide"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: EASE_SILKY }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <AnimatedCard className="surface-card" style={{ padding: 22 }}>
                <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--brand-primary)', marginBottom: 6 }}>
                  CARA MELACAK PESANAN
                </div>
                <div className="grid-3" style={{ gap: 14, marginTop: 12 }}>
                  {[
                    [ReceiptText, '1. Ambil Kode Resi', 'Cek kode berawalan LDR- di nota digital, WhatsApp, atau menu Pesanan.'],
                    [Sparkles, '2. Pantau Tiap Tahap', 'Lihat progres mulai dari jemput kurir, cuci uap, setrika, hingga siap antar.'],
                    [Truck, '3. Privasi Tetap Aman', 'Nomor telepon disamarkan & alamat pribadi tidak ditampilkan di halaman publik.'],
                  ].map(([Icon, title, desc]) => (
                    <div key={title} className="surface-card-sm" style={{ padding: 14, background: 'var(--bg-subtle)' }}>
                      <div style={{ width: 34, height: 34, borderRadius: 11, background: 'var(--brand-tint)', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 9 }}>
                        <Icon size={17} />
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>{title}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>{desc}</div>
                    </div>
                  ))}
                </div>
              </AnimatedCard>

              <div style={{ padding: '12px 16px', borderRadius: 999, background: 'var(--brand-tint)', color: 'var(--brand-primary)', fontSize: 12.5, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, textAlign: 'center' }}>
                <ShieldCheck size={16} /> Privasi Terjaga · Data email & alamat pribadi pelanggan disembunyikan
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {order && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* FigCraft Forest Teal Live Status Pass (Page 05) */}
            <div className="wallet-pass wallet-pass-qris">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ padding: '4px 10px', borderRadius: 99, background: 'rgba(255,255,255,0.18)', fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  {ORDER_STATUS_META[order.status]?.label || order.status}
                </span>
                <span style={{ fontSize: 12.5, fontWeight: 700, opacity: 0.9 }}>
                  {PAYMENT_STATUS_META[order.paymentStatus]?.label || order.paymentStatus} · {order.ticketCode}
                </span>
              </div>
              <div style={{ fontSize: 21, fontWeight: 800, marginTop: 12 }}>
                {order.items.map((i) => `${i.serviceName} · ${i.qty} ${i.unit}`).join(', ')}
              </div>
              <div style={{ fontSize: 13, opacity: 0.86, marginTop: 4 }}>
                {order.customerName} ({order.customerPhoneMasked}) · Total {formatRupiah(order.grandTotal || order.totalAmount)}
              </div>
              <div style={{ marginTop: 14, height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: '#8CF0DA', borderRadius: 99 }} />
              </div>
            </div>

            {/* Vertical Timeline Card */}
            <div className="surface-card" style={{ padding: 22 }}>
              <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>Riwayat Status Cucian</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
                {(order.statusHistory || []).slice().reverse().map((h, i) => (
                  <div key={i} style={{ display: 'flex', gap: 12 }}>
                    <CheckCircle2
                      size={20}
                      fill={i === 0 ? '#156156' : 'none'}
                      color={i === 0 ? '#ffffff' : 'var(--brand-primary)'}
                      style={{ flexShrink: 0, marginTop: 1 }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14.5 }}>{h.label}</div>
                      {h.note && <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 2 }}>{h.note}</div>}
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                        {formatDateTime(h.at)} · {h.actorName}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Privacy Assurance Pill (FigCraft Page 05) */}
            <div style={{ padding: '12px 16px', borderRadius: 999, background: 'var(--brand-tint)', color: 'var(--brand-primary)', fontSize: 12.5, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, textAlign: 'center' }}>
              <ShieldCheck size={16} /> Privasi Terjaga · Email & alamat pribadi pelanggan disembunyikan
            </div>

            <Link to={isAuthenticated ? roleHomePath(user?.role) : '/masuk'}>
              <SpringButton className="btn btn-secondary btn-block">
                {isAuthenticated ? 'Buka Dashboard Saya' : 'Masuk untuk Kelola Pesanan'}
              </SpringButton>
            </Link>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
