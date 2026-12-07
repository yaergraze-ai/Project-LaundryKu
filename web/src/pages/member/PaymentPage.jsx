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
import { calculateClientPaymentFee, formatDateTime, formatRupiah } from '../../lib/format.js';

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
  const chId = pay.channel || 'qris';
  const allChannels = [...(channelsData.channels || []), ...(channelsData.cod ? [channelsData.cod] : [])];
  const chMeta = allChannels.find((c) => c.id === chId);
  const isPaid = order.paymentStatus === 'lunas';

  const activeCategory =
    chId === 'qris' || chId === 'gopay' || chId === 'shopeepay'
      ? 'qris'
      : chId.startsWith('va_')
        ? 'va'
        : chId === 'alfamart' || chId === 'indomaret'
          ? 'retail'
          : 'paylater';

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

            {/* Metallic Sapphire VA Pass OR Clean QRIS Card (FigCraft Page 03 & 08) */}
            {pay.qrUrl ? (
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
                    {pay.qrString && (
                      <SpringButton className="btn btn-soft btn-block" onClick={() => copyText(pay.qrString, 'Kode QRIS Midtrans')}>
                        <Copy size={15} /> Salin Kode Midtrans
                      </SpringButton>
                    )}
                    {pay.simulatorUrl && (
                      <a href={pay.simulatorUrl} target="_blank" rel="noreferrer">
                        <SpringButton className="btn btn-secondary btn-block">
                          <ExternalLink size={15} /> Buka Simulator QRIS
                        </SpringButton>
                      </a>
                    )}
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.5 }}>
                      Pindai lewat DANA, GoPay, OVO, ShopeePay, atau M-Banking Anda. Berlaku hingga {formatDateTime(pay.expiredAt)}.
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className={`wallet-pass ${activeCategory === 'retail' ? 'wallet-pass-retail' : 'wallet-pass-bca'}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ padding: '6px 12px', borderRadius: 99, background: '#fff', color: '#0060AF', fontWeight: 800, fontSize: 13 }}>
                    {chMeta?.shortLabel || chId.toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>{pay.channelLabel || 'Virtual Account'}</div>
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
                  Otomatis terverifikasi via Midtrans Core API
                </div>
              </div>
            )}

            {/* Primary Bottom Check Status CTA (FigCraft Page 03 & 08) */}
            {pay.midtransOrderId && (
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
              const fee = calculateClientPaymentFee(ch.id, order.totalAmount);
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
