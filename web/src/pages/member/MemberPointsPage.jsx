import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Sparkles, Copy, Check, ArrowUpRight, ArrowDownLeft, Ticket, Clock } from 'lucide-react';
import {
  PageTransition,
  AnimatedCard,
  SpringButton,
  EmptyState,
  SkeletonBlock,
} from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime, formatRupiah, formatVoucherExpiry } from '../../lib/format.js';

export function MemberPointsPage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [redeemingId, setRedeemingId] = useState('');
  const [latestVoucher, setLatestVoucher] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');

  const load = useCallback(async () => {
    try {
      const [ptsRes, vchRes] = await Promise.all([api.get('/api/points'), api.get('/api/vouchers')]);
      setData(ptsRes.data);
      setVouchers(vchRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRedeem = async (reward) => {
    if (!window.confirm(`Tukar ${reward.pointsCost} poin untuk mendapatkan ${reward.title}?`)) return;
    setRedeemingId(reward.id);
    try {
      const res = await api.post('/api/points/redeem', { rewardId: reward.id });
      setLatestVoucher(res.data?.voucher || null);
      showToast(res.pesan);
      await Promise.all([load(), refreshUser()]);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRedeemingId('');
    }
  };

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    showToast(`Kode ${code} disalin.`);
    setTimeout(() => setCopiedCode(''), 1800);
  };

  const points = data?.points || 0;
  const tier = data?.tier || 'Bronze';
  const target = points >= 500 ? 1000 : points >= 100 ? 500 : 100;
  const pct = Math.min(100, Math.round((points / target) * 100));

  return (
    <PageTransition>
      <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 30px)', fontWeight: 800 }}>Voucher &amp; Poin Pelanggan</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
            Kumpulkan 1 poin setiap transaksi lunas Rp 1.000, lalu tukarkan menjadi voucher potongan cucian.
          </p>
        </div>

        <AnimatedCard className="wallet-pass wallet-pass-obsidian">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <span style={{ padding: '4px 11px', borderRadius: 99, background: 'rgba(255,255,255,0.14)', fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                LEVEL {tier.toUpperCase()}
              </span>
              <div className="tabular font-display" style={{ fontSize: 'clamp(30px, 4vw, 40px)', fontWeight: 800, marginTop: 8 }}>
                {points.toLocaleString('id-ID')} Poin
              </div>
            </div>
            <div style={{ width: 52, height: 52, borderRadius: 16, background: 'rgba(255,255,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={26} />
            </div>
          </div>
          <div style={{ marginTop: 14, height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: '#78DFCA', borderRadius: 99 }} />
          </div>
          <div style={{ fontSize: 12, opacity: 0.8, marginTop: 8 }}>
            {data?.nextTier
              ? `Kumpulkan ${data.nextTier.remaining} poin lagi untuk naik ke level ${data.nextTier.name}`
              : 'Selamat! Anda berada di level tertinggi LaundryKu.'}
          </div>
        </AnimatedCard>

        {latestVoucher && (
          <AnimatedCard className="surface-card-sm" style={{ padding: 18, background: 'var(--brand-tint)', borderColor: 'var(--brand-primary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--brand-primary)', textTransform: 'uppercase' }}>
                  Voucher Baru Siap Digunakan
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{latestVoucher.code}</div>
                <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                  Potongan {formatRupiah(latestVoucher.discountValue)} · Min. transaksi {formatRupiah(latestVoucher.minOrder)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <SpringButton className="btn btn-secondary btn-sm" onClick={() => copyCode(latestVoucher.code)}>
                  {copiedCode === latestVoucher.code ? <Check size={14} /> : <Copy size={14} />} Salin Kode
                </SpringButton>
                <Link to={`/member/pesan?voucher=${encodeURIComponent(latestVoucher.code)}`}>
                  <SpringButton className="btn btn-primary btn-sm">
                    <Ticket size={14} /> Pakai Sekarang
                  </SpringButton>
                </Link>
              </div>
            </div>
          </AnimatedCard>
        )}

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Voucher Tersedia &amp; Milik Saya ({vouchers.length})</h2>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Menampilkan sisa kuota &amp; masa berlaku aktif</span>
          </div>
          {loading ? (
            <div className="grid-2">
              <SkeletonBlock height={124} radius={18} />
              <SkeletonBlock height={124} radius={18} />
            </div>
          ) : vouchers.length === 0 ? (
            <EmptyState
              icon={Ticket}
              title="Belum ada voucher aktif tersedia"
              description="Tukarkan poin Anda di bawah atau tunggu promo baru dari outlet LaundryKu."
            />
          ) : (
            <div className="grid-2">
              {vouchers.map((v) => {
                const rem = v.remainingQuota ?? Math.max(0, (v.quota || 0) - (v.usedCount || 0));
                const exp = formatVoucherExpiry(v.expiresAt);
                const isPersonal = Boolean(v.isPersonal || v.ownerId);
                const benefit =
                  v.discountType === 'percent'
                    ? `Diskon ${v.discountValue}%${v.maxDiscount ? ` (maks ${formatRupiah(v.maxDiscount)})` : ''}`
                    : `Potongan ${formatRupiah(v.discountValue)}`;
                return (
                  <AnimatedCard
                    key={v._id}
                    hoverable
                    className="surface-card-sm card-glow"
                    style={{
                      padding: 16,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      borderColor: isPersonal ? 'var(--brand-primary)' : undefined,
                      background: isPersonal ? '#F5FBF9' : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`badge ${isPersonal ? 'badge-teal' : 'badge-neutral'}`}>
                        {isPersonal ? 'Khusus Kamu' : 'Promo Umum'}
                      </span>
                      <span className={`badge ${rem <= 5 ? 'badge-terracotta' : 'badge-info'}`}>
                        {isPersonal ? `Sisa ${rem}x pakai` : `Sisa ${rem}/${v.quota} kuota`}
                      </span>
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--brand-primary)', letterSpacing: '0.02em' }}>{v.code}</div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{v.title}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                      {benefit} · Min. {formatRupiah(v.minOrder)}
                    </div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, color: exp.soon ? 'var(--status-danger)' : 'var(--ink-muted)' }}>
                      <Clock size={13} /> {exp.label}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => copyCode(v.code)}>
                        {copiedCode === v.code ? <Check size={13} /> : <Copy size={13} />} Salin
                      </button>
                      <Link to={`/member/pesan?voucher=${encodeURIComponent(v.code)}`} style={{ flex: 1 }}>
                        <SpringButton className="btn btn-primary btn-sm btn-block">
                          <Ticket size={13} /> Pakai
                        </SpringButton>
                      </Link>
                    </div>
                  </AnimatedCard>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <h2 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 800 }}>Tukar Poin Jadi Voucher</h2>
          <div className="grid-3">
            {(data?.rewards || []).map((r) => {
              const enough = points >= r.pointsCost;
              return (
                <AnimatedCard key={r.id} hoverable className="surface-card-sm card-glow" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--brand-tint)', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Gift size={18} />
                    </div>
                    <span className="badge badge-teal">{r.pointsCost} Poin</span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{r.title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', flex: 1 }}>{r.description}</div>
                  <SpringButton
                    className={`btn ${enough ? 'btn-primary' : 'btn-secondary'} btn-sm btn-block`}
                    disabled={!enough || redeemingId === r.id}
                    onClick={() => handleRedeem(r)}
                  >
                    {redeemingId === r.id ? 'Menukar...' : enough ? 'Tukar Sekarang' : `Kurang ${r.pointsCost - points} poin`}
                  </SpringButton>
                </AnimatedCard>
              );
            })}
          </div>
        </div>

        <div className="surface-card" style={{ padding: 20 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 800 }}>Riwayat Poin</h2>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <SkeletonBlock height={54} radius={14} />
              <SkeletonBlock height={54} radius={14} />
            </div>
          ) : (data?.history || []).length === 0 ? (
            <EmptyState
              borderless
              icon={Sparkles}
              title="Belum ada riwayat mutasi poin"
              description="Poin otomatis masuk setiap kali pesanan laundry Anda selesai dibayar."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.history.map((log) => {
                const isEarn = log.delta > 0;
                return (
                  <div
                    key={log._id}
                    className="surface-card-sm"
                    style={{ padding: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 10,
                          background: isEarn ? 'var(--brand-tint)' : '#FFF4E5',
                          color: isEarn ? 'var(--brand-primary)' : '#B4690E',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {isEarn ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{log.description}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{formatDateTime(log.createdAt)}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <strong className="tabular" style={{ color: isEarn ? 'var(--brand-primary)' : 'var(--accent-terracotta)', fontSize: 14.5 }}>
                        {isEarn ? `+${log.delta}` : log.delta} poin
                      </strong>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>Saldo {log.balanceAfter}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
