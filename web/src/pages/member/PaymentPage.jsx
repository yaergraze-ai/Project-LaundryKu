import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Copy,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  ChevronDown,
  ArrowLeft,
  Repeat,
  ShieldCheck,
} from 'lucide-react';
import {
  PageTransition,
  SpringButton,
  PaymentStatusBadge,
  BottomSheetModal,
} from '../../components/MotionPrimitives.jsx';
import { PaymentLogo, QrisEwalletStrip } from '../../components/PaymentLogo.jsx';
import { api } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { calculateClientPaymentFee, formatDateTime, formatRupiah } from '../../lib/format.js';

export function PaymentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [channelsData, setChannelsData] = useState({ channels: [], cod: null });
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(true);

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

  if (loading) {
    return <div className="surface-card" style={{ padding: 28 }}>Memuat kartu pembayaran...</div>;
  }
  if (!order) {
    return <div className="surface-card" style={{ padding: 28 }}>Pesanan tidak ditemukan.</div>;
  }

  const pay = order.payment || {};
  const chId = pay.channel || 'qris';
  const allChannels = [...(channelsData.channels || []), ...(channelsData.cod ? [channelsData.cod] : [])];
  const chMeta = allChannels.find((c) => c.id === chId);

  const isPaid = order.paymentStatus === 'lunas';
  const isQris = chId === 'qris' || chId === 'gopay' || chId === 'shopeepay';
  const isRetail = chId === 'alfamart' || chId === 'indomaret';
  const passClass = isQris ? 'wallet-pass-qris' : isRetail ? 'wallet-pass-retail' : 'wallet-pass-bca';

  return (
    <PageTransition>
      <div style={{ maxWidth: 680, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <Link to={`/member/pesanan/${order._id}`} className="btn btn-ghost btn-sm">
            <ArrowLeft size={15} /> Kembali ke Detail Pesanan
          </Link>
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>

        {/* Paid Celebration Card */}
        {isPaid ? (
          <div className="surface-card" style={{ padding: 28, textAlign: 'center' }}>
            <div style={{ width: 64, height: 64, margin: '0 auto 14px', borderRadius: 99, background: 'var(--status-success-bg)', color: 'var(--status-success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={34} />
            </div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Pembayaran Lunas!</h1>
            <p style={{ margin: '8px auto 20px', maxWidth: 400, color: 'var(--ink-secondary)' }}>
              Terima kasih! Tagihan <strong>{order.ticketCode}</strong> sebesar <strong className="tabular">{formatRupiah(order.grandTotal || order.totalAmount)}</strong> telah terverifikasi.
            </p>
            <Link to={`/member/pesanan/${order._id}`}>
              <SpringButton className="btn btn-primary">Lihat Struk Digital & Progres</SpringButton>
            </Link>
          </div>
        ) : (
          <>
            {/* Apple Wallet Pass */}
            <div className={`wallet-pass ${passClass}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <PaymentLogo channel={chId} />
                  <div>
                    <div style={{ fontSize: 12, opacity: 0.82, fontWeight: 600 }}>LAUNDRYKU PAYMENT PASS</div>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>{pay.channelLabel || 'Pilih Metode Bayar'}</div>
                  </div>
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, padding: '5px 10px', borderRadius: 99, background: 'rgba(255,255,255,0.18)' }}>
                  {order.ticketCode}
                </span>
              </div>

              <div style={{ marginTop: 22 }}>
                <div style={{ fontSize: 12, opacity: 0.8 }}>Total yang Harus Dibayar</div>
                <div className="tabular" style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-0.02em', marginTop: 2 }}>
                  {formatRupiah(order.grandTotal || order.totalAmount)}
                </div>
                {pay.expiredAt && (
                  <div style={{ fontSize: 12, opacity: 0.84, marginTop: 4 }}>
                    Batas waktu: {formatDateTime(pay.expiredAt)}
                  </div>
                )}
              </div>

              {/* Dynamic Payment Instruction Area inside Pass */}
              {pay.vaNumber && (
                <div style={{ marginTop: 20, padding: 16, borderRadius: 18, background: 'rgba(255,255,255,0.14)', backdropFilter: 'blur(12px)' }}>
                  <div style={{ fontSize: 11.5, opacity: 0.84, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Nomor Virtual Account
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                    <span className="tabular" style={{ fontSize: 22, fontWeight: 800, letterSpacing: '0.06em', wordBreak: 'break-all' }}>
                      {pay.vaNumber}
                    </span>
                    <SpringButton
                      className="btn btn-sm"
                      style={{ background: '#fff', color: '#093E8A' }}
                      onClick={() => copyText(pay.vaNumber, 'Nomor VA')}
                    >
                      <Copy size={14} /> Salin Nomor
                    </SpringButton>
                  </div>
                </div>
              )}

              {pay.billerCode && pay.billKey && (
                <div style={{ marginTop: 20, padding: 16, borderRadius: 18, background: 'rgba(255,255,255,0.14)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 11, opacity: 0.8 }}>Biller Code</div>
                    <div className="tabular" style={{ fontSize: 20, fontWeight: 800 }}>{pay.billerCode}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, opacity: 0.8 }}>Bill Key</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="tabular" style={{ fontSize: 20, fontWeight: 800 }}>{pay.billKey}</span>
                      <button type="button" className="btn btn-sm" style={{ padding: '4px 8px', background: '#fff', color: '#093E8A' }} onClick={() => copyText(pay.billKey, 'Bill Key')}>
                        <Copy size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {pay.paymentCode && (
                <div style={{ marginTop: 20, padding: 16, borderRadius: 18, background: 'rgba(255,255,255,0.14)' }}>
                  <div style={{ fontSize: 11.5, opacity: 0.84 }}>Kode Pembayaran Kasir Gerai</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 6 }}>
                    <span className="tabular" style={{ fontSize: 24, fontWeight: 800, letterSpacing: '0.08em' }}>{pay.paymentCode}</span>
                    <SpringButton className="btn btn-sm" style={{ background: '#fff', color: '#141715' }} onClick={() => copyText(pay.paymentCode, 'Kode Pembayaran')}>
                      <Copy size={14} /> Salin
                    </SpringButton>
                  </div>
                </div>
              )}

              {pay.qrUrl && (
                <div style={{ marginTop: 20, padding: 18, borderRadius: 20, background: '#fff', color: 'var(--ink-primary)', textAlign: 'center' }}>
                  <img
                    src={pay.qrUrl}
                    alt="Kode QR Pembayaran QRIS LaundryKu"
                    style={{ width: 210, height: 210, margin: '0 auto', borderRadius: 12, objectFit: 'contain' }}
                  />
                  <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 10, color: 'var(--ink-secondary)' }}>
                    Pindai menggunakan DANA, GoPay, OVO, ShopeePay, atau M-Banking
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
                    <QrisEwalletStrip />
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
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              {pay.midtransOrderId && (
                <SpringButton className="btn btn-primary btn-block" disabled={syncing} onClick={handleSync}>
                  <RefreshCw size={16} />
                  {syncing ? 'Memeriksa...' : 'Cek Status Pembayaran'}
                </SpringButton>
              )}
              {pay.simulatorUrl && (
                <a href={pay.simulatorUrl} target="_blank" rel="noreferrer" style={{ display: 'block' }}>
                  <SpringButton className="btn btn-secondary btn-block">
                    <ExternalLink size={15} /> Simulator Midtrans
                  </SpringButton>
                </a>
              )}
              <SpringButton className="btn btn-soft btn-block" onClick={() => setModalOpen(true)}>
                <Repeat size={15} /> Ganti Metode Bayar
              </SpringButton>
            </div>
          </>
        )}

        {/* Transparent Fee Breakdown Card */}
        <div className="surface-card-sm" style={{ padding: 20 }}>
          <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={17} color="var(--brand-primary)" /> Rincian Tagihan Transparan
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--ink-secondary)' }}>Subtotal Layanan</span>
              <span className="tabular">{formatRupiah(order.subtotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--ink-secondary)' }}>Ongkos Jemput-Antar</span>
              <span className="tabular">{order.deliveryFee === 0 ? 'GRATIS' : formatRupiah(order.deliveryFee)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--status-success)' }}>
                <span>Diskon Voucher ({order.voucherCode})</span>
                <span className="tabular">-{formatRupiah(order.discountAmount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--ink-secondary)' }}>Biaya Layanan Pembayaran</span>
              <span className="tabular">{order.paymentFee === 0 ? 'Gratis' : formatRupiah(order.paymentFee)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid var(--border-hairline)', fontWeight: 800, fontSize: 16 }}>
              <span>Total Dibayar</span>
              <span className="tabular" style={{ color: 'var(--brand-primary)' }}>{formatRupiah(order.grandTotal || order.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* How to Pay Accordion */}
        {chMeta?.instructions && (
          <div className="surface-card-sm" style={{ overflow: 'hidden' }}>
            <button
              type="button"
              onClick={() => setGuideOpen((v) => !v)}
              style={{
                width: '100%',
                border: 'none',
                background: 'transparent',
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontWeight: 700,
                fontSize: 14.5,
                cursor: 'pointer',
              }}
            >
              <span>Cara Pembayaran ({chMeta.shortLabel})</span>
              <ChevronDown size={17} style={{ transform: guideOpen ? 'rotate(180deg)' : 'none', transition: 'transform 200ms' }} />
            </button>
            {guideOpen && (
              <ol style={{ margin: '0 0 18px', paddingLeft: 38, paddingRight: 20, fontSize: 13.5, color: 'var(--ink-secondary)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {chMeta.instructions.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ol>
            )}
          </div>
        )}

        {/* Switch Payment Method Modal */}
        <BottomSheetModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Ganti Metode Pembayaran"
          subtitle="Nomor VA / QR baru akan dibuat otomatis sesuai kanal pilihan Anda."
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
                  <span className="tabular" style={{ fontSize: 12.5, fontWeight: 700, color: fee === 0 ? 'var(--status-success)' : 'var(--ink-secondary)' }}>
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
