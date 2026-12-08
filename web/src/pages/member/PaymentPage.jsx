import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Copy,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  ChevronRight,
  ArrowLeft,
  Repeat,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import {
  PageTransition,
  SpringButton,
  SegmentedControl,
  PaymentStatusBadge,
  BottomSheetModal,
} from '../../components/MotionPrimitives.jsx';
import { PaymentLogo, QrisEwalletStrip } from '../../components/PaymentLogo.jsx';
import { api } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { computeFeeFromChannel, formatCountdown, formatDateTime, formatRupiah } from '../../lib/format.js';

function formatVaSpaced(va = '') {
  return String(va).replace(/(.{4,5})(?=.)/g, '$1 ').trim();
}

export function PaymentPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [channelsData, setChannelsData] = useState({ channels: [], cod: null });
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [autoExpiredSynced, setAutoExpiredSynced] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [ordRes, chRes] = await Promise.all([
        api.get(`/api/orders/${id}`),
        api.get('/api/payments/channels'),
      ]);
      setOrder(ordRes.data);
      setChannelsData(chRes.data || { channels: [], cod: null });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const paymentExpiredAt = order?.payment?.expiredAt || null;
  const isWaitingDigital = order?.paymentStatus === 'menunggu_pembayaran' && Boolean(paymentExpiredAt);

  useEffect(() => {
    if (!isWaitingDigital) return undefined;
    setAutoExpiredSynced(false);
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isWaitingDigital, paymentExpiredAt]);

  useEffect(() => {
    if (!isWaitingDigital || autoExpiredSynced) return;
    if (new Date(paymentExpiredAt).getTime() <= nowMs) {
      setAutoExpiredSynced(true);
      loadData();
    }
  }, [isWaitingDigital, paymentExpiredAt, nowMs, autoExpiredSynced, loadData]);

  const copyText = async (val, label) => {
    try {
      await navigator.clipboard.writeText(String(val));
      showToast(`${label} berhasil disalin!`);
    } catch {
      showToast(`Kode: ${val}`, 'info');
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await api.post(`/api/payments/orders/${id}/sync`, {});
      setOrder(res.data);
      showToast(res.pesan, res.data.paymentStatus === 'lunas' ? 'success' : 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleSwitchChannel = async (channelId) => {
    setSwitching(true);
    try {
      const res = await api.post(`/api/payments/orders/${id}/pay`, { channel: channelId });
      setOrder(res.data);
      setModalOpen(false);
      showToast(res.pesan);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSwitching(false);
    }
  };

  if (loading) return <div className="surface-card" style={{ padding: 28 }}>Memuat kartu pembayaran...</div>;
  if (!order) return <div className="surface-card" style={{ padding: 28 }}>Pesanan tidak ditemukan.</div>;

  const pay = order.payment || {};
  const chId = pay.channel || '';
  const allChannels = [...(channelsData.channels || []), ...(channelsData.cod ? [channelsData.cod] : [])];
  const chMeta = allChannels.find((c) => c.id === (chId || 'qris'));
  const isPaid = order.paymentStatus === 'lunas';
  const isCod = chId === 'cod' || chId === 'cash';
  const countdown = formatCountdown(pay.expiredAt, nowMs);
  const isExpired =
    !isPaid &&
    !isCod &&
    (order.paymentStatus === 'kadaluarsa' ||
      (order.paymentStatus === 'menunggu_pembayaran' && Boolean(pay.expiredAt) && countdown.expired));
  const hasActiveDigital = Boolean(
    pay.midtransOrderId || pay.qrUrl || pay.vaNumber || pay.billKey || pay.paymentCode || pay.redirectUrl
  );

  const activeCategory =
    chId === 'qris' || chId === 'gopay' || chId === 'shopeepay'
      ? 'qris'
      : chId.startsWith('va_')
        ? 'va'
        : chId === 'alfamart' || chId === 'indomaret'
          ? 'retail'
          : chId === 'akulaku' || chId === 'kredivo'
            ? 'paylater'
            : '';

  const quickCategorySwitch = (cat) => {
    if (switching) return;
    if (cat === 'qris') handleSwitchChannel('qris');
    else if (cat === 'va') handleSwitchChannel('va_bca');
    else if (cat === 'retail') handleSwitchChannel('alfamart');
    else if (cat === 'paylater') handleSwitchChannel('kredivo');
  };

  return (
    <PageTransition>
      <div style={{ maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <Link to={`/member/pesanan/${order._id}`} className="btn btn-ghost btn-sm">
            <ArrowLeft size={15} /> Kembali ke Detail
          </Link>
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>

        {isPaid ? (
          <div className="surface-card" style={{ padding: 30, textAlign: 'center' }}>
            <div style={{ width: 64, height: 64, margin: '0 auto 14px', borderRadius: 99, background: 'var(--brand-tint)', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={34} />
            </div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Pembayaran Lunas!</h1>
            <p style={{ margin: '8px auto 20px', maxWidth: 400, color: 'var(--ink-secondary)' }}>
              Tagihan <strong>{order.ticketCode}</strong> sebesar <strong className="tabular">{formatRupiah(order.grandTotal || order.totalAmount)}</strong> telah terverifikasi lunas.
            </p>
            <Link to={`/member/pesanan/${order._id}`}>
              <SpringButton className="btn btn-primary">Lihat Struk Digital & Progres</SpringButton>
            </Link>
          </div>
        ) : (
          <>
            {/* Top Summary Pill Card (FigCraft Page 03) */}
            <div className="surface-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', letterSpacing: '0.06em' }}>
                  TOTAL BAYAR · {order.ticketCode}
                </div>
                <div className="tabular font-display" style={{ fontSize: 26, fontWeight: 800, marginTop: 2 }}>
                  {formatRupiah(order.grandTotal || order.totalAmount)}
                </div>
                <div className="tabular" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                  Tagihan {formatRupiah(order.totalAmount)} + Biaya Admin {formatRupiah(order.paymentFee || 0)}
                </div>
              </div>
              <SpringButton className="btn btn-soft btn-sm" onClick={() => setModalOpen(true)}>
                <Repeat size={14} /> Ganti Kanal
              </SpringButton>
            </div>

            {/* 1-Tap Category Switcher (FigCraft Page 03: QRIS | VA Bank | Retail | PayLater) */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <SegmentedControl
                layoutId="pay-cat-seg"
                value={activeCategory}
                onChange={quickCategorySwitch}
                options={[
                  { value: 'qris', label: 'QRIS' },
                  { value: 'va', label: 'VA Bank' },
                  { value: 'retail', label: 'Retail' },
                  { value: 'paylater', label: 'PayLater' },
                ]}
              />
            </div>

            {/* Live Payment Expiry Countdown Bar */}
            {!isCod && hasActiveDigital && pay.expiredAt && !isExpired && (
              <div
                className="surface-card-sm"
                style={{
                  padding: '12px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  background: countdown.urgent ? '#FFF2F0' : '#F4FAF8',
                  borderColor: countdown.urgent ? 'var(--status-danger)' : 'var(--brand-primary)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <Clock size={17} color={countdown.urgent ? 'var(--status-danger)' : 'var(--brand-primary)'} />
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: countdown.urgent ? 'var(--status-danger)' : 'var(--brand-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Selesaikan Pembayaran Sebelum
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', fontWeight: 600 }}>
                      {formatDateTime(pay.expiredAt)} WIB
                    </div>
                  </div>
                </div>
                <span
                  className="tabular badge"
                  style={{
                    background: countdown.urgent ? 'var(--status-danger)' : 'var(--brand-primary)',
                    color: '#fff',
                    fontSize: 13,
                    padding: '6px 12px',
                  }}
                >
                  Sisa {countdown.text}
                </span>
              </div>
            )}

            {/* Expired Payment OR Uncharged order OR COD OR QRIS OR VA/Retail Pass */}
            {isExpired ? (
              <div
                className="surface-card"
                style={{
                  padding: 24,
                  borderColor: 'var(--status-danger)',
                  borderWidth: 1.8,
                  background: '#FFF7F6',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 14, background: '#FFE2DE', color: 'var(--status-danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <AlertTriangle size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--status-danger)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                      TAGIHAN KEDALUWARSA
                    </div>
                    <h2 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 800 }}>Batas Waktu Pembayaran Habis</h2>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                  Kode pembayaran <strong>{pay.channelLabel || chMeta?.shortLabel || 'digital'}</strong> telah berakhir
                  {pay.expiredAt ? ` pada ${formatDateTime(pay.expiredAt)} WIB` : ''}. Jangan transfer ke kode lama — buat tagihan baru atau pindah ke metode lain / COD.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
                  <SpringButton
                    className="btn btn-primary"
                    disabled={switching}
                    onClick={() => handleSwitchChannel(chId || 'qris')}
                  >
                    <RefreshCw size={15} /> {switching ? 'Membuat...' : `Buat Tagihan ${chMeta?.shortLabel || 'Baru'}`}
                  </SpringButton>
                  <SpringButton
                    className="btn btn-secondary"
                    disabled={switching}
                    onClick={() => setModalOpen(true)}
                  >
                    <Repeat size={15} /> Pilih Metode Lain / COD
                  </SpringButton>
                </div>
              </div>
            ) : !hasActiveDigital && !isCod ? (
              <div className="surface-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--brand-primary)', letterSpacing: '0.07em' }}>
                    BELUM ADA TAGIHAN AKTIF
                  </div>
                  <h2 style={{ margin: '4px 0 6px', fontSize: 20, fontWeight: 800 }}>Pilih Metode Pembayaran</h2>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                    Buat tagihan pembayaran digital instan (QRIS, Virtual Account, E-Wallet, Retail) atau pilih Bayar di Tempat (COD).
                  </p>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                  <SpringButton className="btn btn-primary" disabled={switching} onClick={() => handleSwitchChannel('qris')}>
                    Bayar QRIS Instan
                  </SpringButton>
                  <SpringButton className="btn btn-secondary" disabled={switching} onClick={() => handleSwitchChannel('va_bca')}>
                    BCA Virtual Account
                  </SpringButton>
                  <SpringButton className="btn btn-soft" disabled={switching} onClick={() => handleSwitchChannel('cod')}>
                    Bayar di Tempat (COD)
                  </SpringButton>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalOpen(true)}>
                  Lihat Semua 14 Kanal Pembayaran
                </button>
              </div>
            ) : isCod ? (
              <div className="wallet-pass wallet-pass-qris">
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <PaymentLogo channel="cod" size="lg" onDark />
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>Bayar di Tempat (COD / Tunai)</div>
                    <div style={{ fontSize: 12, opacity: 0.86 }}>Tanpa Biaya Admin · Bayar ke Kurir / Kasir Outlet</div>
                  </div>
                </div>
                <p style={{ margin: '18px 0 16px', fontSize: 13.5, lineHeight: 1.6, opacity: 0.92 }}>
                  Siapkan uang tunai sebesar <strong>{formatRupiah(order.totalAmount)}</strong> saat pakaian diantar atau diambil. Kurir/staf akan mengonfirmasi status Lunas langsung di aplikasi.
                </p>
                <SpringButton
                  className="btn btn-sm"
                  style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}
                  onClick={() => setModalOpen(true)}
                >
                  <Repeat size={14} /> Ubah ke Pembayaran Digital (QRIS / VA)
                </SpringButton>
              </div>
            ) : pay.qrUrl ? (
              <div className="surface-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <QrisEwalletStrip feeLabel={formatRupiah(order.paymentFee || 500)} />

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center' }}>
                  <div style={{ padding: 10, borderRadius: 18, background: 'var(--bg-subtle)', border: '1px solid var(--border-hairline)', margin: '0 auto' }}>
                    <img
                      src={pay.qrUrl}
                      alt="QRIS Pembayaran LaundryKu"
                      style={{ width: 170, height: 170, borderRadius: 10, objectFit: 'contain' }}
                    />
                  </div>
                  <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {pay.simulatorUrl ? (
                      <>
                        <SpringButton className="btn btn-soft btn-block" onClick={() => copyText(pay.qrUrl, 'URL QR Simulator')}>
                          <Copy size={15} /> Salin URL QR Simulator
                        </SpringButton>
                        <a href={pay.simulatorUrl} target="_blank" rel="noreferrer">
                          <SpringButton className="btn btn-secondary btn-block">
                            <ExternalLink size={15} /> Buka Simulator QRIS
                          </SpringButton>
                        </a>
                        <div style={{ fontSize: 12, color: 'var(--brand-primary)', fontWeight: 600, lineHeight: 1.5 }}>
                          Mode Demo: Salin URL QR → Buka Simulator → Tempel di kolom QR Code Image URL → Scan QR → Pay → Cek Status.
                        </div>
                      </>
                    ) : (
                      <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                        Pindai kode QR ini lewat DANA, GoPay, OVO, ShopeePay, atau Mobile Banking Anda. Berlaku hingga {formatDateTime(pay.expiredAt)}.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className={`wallet-pass ${activeCategory === 'retail' ? 'wallet-pass-retail' : 'wallet-pass-bca'}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <PaymentLogo channel={chId} size="lg" onDark />
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>{pay.channelLabel || chMeta?.label || 'Virtual Account'}</div>
                    <div style={{ fontSize: 12, opacity: 0.84 }}>
                      Biaya Admin {formatRupiah(order.paymentFee || 0)} · Berlaku s/d {formatDateTime(pay.expiredAt)}
                    </div>
                  </div>
                </div>

                {pay.vaNumber && (
                  <div style={{ marginTop: 22 }}>
                    <div style={{ fontSize: 11, opacity: 0.82, letterSpacing: '0.09em', textTransform: 'uppercase' }}>
                      NOMOR VIRTUAL ACCOUNT
                    </div>
                    <div className="tabular font-display" style={{ fontSize: 'clamp(20px, 4vw, 27px)', fontWeight: 800, letterSpacing: '0.06em', marginTop: 4, wordBreak: 'break-word' }}>
                      {formatVaSpaced(pay.vaNumber)}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 18 }}>
                      <SpringButton
                        className="btn btn-sm"
                        style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', backdropFilter: 'blur(10px)' }}
                        onClick={() => copyText(pay.vaNumber, 'Nomor VA')}
                      >
                        <Copy size={14} /> Salin Nomor VA
                      </SpringButton>
                      {pay.simulatorUrl && (
                        <a href={pay.simulatorUrl} target="_blank" rel="noreferrer">
                          <SpringButton
                            className="btn btn-sm btn-block"
                            style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', border: '1px solid rgba(255,255,255,0.34)' }}
                          >
                            <ExternalLink size={14} /> Simulator Midtrans
                          </SpringButton>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {pay.billerCode && pay.billKey && (
                  <div style={{ marginTop: 20, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 11, opacity: 0.8 }}>Biller Code</div>
                      <div className="tabular" style={{ fontSize: 22, fontWeight: 800 }}>{pay.billerCode}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, opacity: 0.8 }}>Bill Key</div>
                      <div className="tabular" style={{ fontSize: 22, fontWeight: 800 }}>{pay.billKey}</div>
                    </div>
                    <SpringButton
                      className="btn btn-sm"
                      style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}
                      onClick={() => copyText(pay.billKey, 'Bill Key')}
                    >
                      <Copy size={14} /> Salin Bill Key
                    </SpringButton>
                    {pay.simulatorUrl && (
                      <a href={pay.simulatorUrl} target="_blank" rel="noreferrer">
                        <SpringButton className="btn btn-sm btn-block" style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', border: '1px solid rgba(255,255,255,0.34)' }}>
                          <ExternalLink size={14} /> Simulator
                        </SpringButton>
                      </a>
                    )}
                  </div>
                )}

                {pay.paymentCode && (
                  <div style={{ marginTop: 20 }}>
                    <div style={{ fontSize: 11, opacity: 0.8 }}>KODE PEMBAYARAN GERAI</div>
                    <div className="tabular" style={{ fontSize: 26, fontWeight: 800, letterSpacing: '0.08em', marginTop: 4 }}>{pay.paymentCode}</div>
                    <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                      <SpringButton className="btn btn-sm" style={{ background: '#fff', color: '#11181C' }} onClick={() => copyText(pay.paymentCode, 'Kode Bayar')}>
                        <Copy size={14} /> Salin Kode
                      </SpringButton>
                      {pay.simulatorUrl && (
                        <a href={pay.simulatorUrl} target="_blank" rel="noreferrer">
                          <SpringButton className="btn btn-sm" style={{ background: 'rgba(255,255,255,0.15)', color: '#fff' }}>
                            <ExternalLink size={14} /> Simulator
                          </SpringButton>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {pay.redirectUrl && (
                  <div style={{ marginTop: 18 }}>
                    <a href={pay.redirectUrl} target="_blank" rel="noreferrer">
                      <SpringButton className="btn btn-block" style={{ background: '#fff', color: 'var(--ink-primary)' }}>
                        Lanjutkan ke Aplikasi Pembayaran <ExternalLink size={15} />
                      </SpringButton>
                    </a>
                  </div>
                )}

                <div style={{ marginTop: 16, fontSize: 11.5, opacity: 0.78 }}>
                  Status terkonfirmasi otomatis setelah pembayaran berhasil
                </div>
              </div>
            )}

            {/* Primary Bottom Check Status CTA (FigCraft Page 03 & 08) */}
            {pay.midtransOrderId && !isExpired && (
              <SpringButton className="btn btn-primary btn-block btn-lg" disabled={syncing} onClick={handleSync}>
                <RefreshCw size={16} />
                {syncing ? 'Memeriksa Status Midtrans...' : 'Cek Status Pembayaran'}
              </SpringButton>
            )}

            {/* Expandable Cara Pembayaran */}
            {chMeta?.instructions && (
              <div className="ios-grouped-list">
                <button type="button" className="ios-grouped-row" onClick={() => setGuideOpen((v) => !v)}>
                  <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--brand-primary)' }}>
                    Cara Pembayaran ({chMeta.shortLabel})
                  </span>
                  <ChevronRight size={17} color="var(--brand-primary)" style={{ transform: guideOpen ? 'rotate(90deg)' : 'none', transition: 'transform 180ms' }} />
                </button>
                {guideOpen && (
                  <ol style={{ margin: 0, padding: '10px 20px 18px 36px', fontSize: 13.5, color: 'var(--ink-secondary)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {chMeta.instructions.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </>
        )}

        {/* Switch Channel Modal */}
        <BottomSheetModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Pilih Metode Pembayaran Lain"
          subtitle="Nomor VA / QRIS baru dibuat otomatis sesuai kanal pilihan Anda."
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {allChannels.map((ch) => {
              const fee = computeFeeFromChannel(ch, order.totalAmount);
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={switching}
                  onClick={() => handleSwitchChannel(ch.id)}
                  className="surface-card-sm"
                  style={{
                    padding: '11px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    cursor: 'pointer',
                    textAlign: 'left',
                    borderColor: ch.id === chId ? 'var(--brand-primary)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <PaymentLogo channel={ch.id} size="sm" />
                    <span style={{ fontWeight: 700, fontSize: 13.5 }}>{ch.label}</span>
                  </div>
                  <span className="tabular" style={{ fontSize: 12.5, fontWeight: 700, color: fee === 0 ? 'var(--brand-primary)' : 'var(--ink-secondary)' }}>
                    {fee === 0 ? 'Gratis' : `+${formatRupiah(fee)}`}
                  </span>
                </button>
              );
            })}
          </div>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}
