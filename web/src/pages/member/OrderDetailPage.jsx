import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  CreditCard,
  Printer,
  Star,
  MessageCircle,
  CheckCircle2,
  Trash2,
  XCircle,
  ShieldAlert,
  MessageSquareText,
  RefreshCw,
  Scale,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import {
  PageTransition,
  SpringButton,
  OrderStatusBadge,
  PaymentStatusBadge,
  BottomSheetModal,
} from '../../components/MotionPrimitives.jsx';
import { PaymentLogo } from '../../components/PaymentLogo.jsx';
import { api } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime, formatRupiah } from '../../lib/format.js';

export function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [complaintOpen, setComplaintOpen] = useState(false);
  const [complaintSubject, setComplaintSubject] = useState('Pakaian kurang bersih / minta garansi cuci ulang');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [submittingComplaint, setSubmittingComplaint] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [confirmingWeight, setConfirmingWeight] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      const res = await api.get(`/api/orders/${id}`);
      setOrder(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancel = async () => {
    if (!window.confirm('Yakin ingin membatalkan pesanan ini?')) return;
    try {
      const res = await api.put(`/api/orders/${id}/cancel`, { reason: 'Dibatalkan oleh pelanggan' });
      setOrder(res.data);
      showToast('Pesanan berhasil dibatalkan.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Hapus permanen pesanan ini dari daftar Anda?')) return;
    try {
      await api.del(`/api/orders/${id}`);
      showToast('Pesanan berhasil dihapus.');
      navigate('/member/pesanan', { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await api.post(`/api/reviews/${id}`, { rating, comment });
      showToast('Terima kasih atas ulasan bintang Anda!');
      loadOrder();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleComplaint = async (e) => {
    e.preventDefault();
    setSubmittingComplaint(true);
    try {
      const res = await api.post('/api/complaints', {
        orderId: order._id,
        ticketCode: order.ticketCode,
        subject: complaintSubject,
        description: complaintDesc,
      });
      showToast(res.pesan || 'Tiket komplain & garansi berhasil dikirim.');
      setComplaintOpen(false);
      setComplaintDesc('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingComplaint(false);
    }
  };

  const handleReorder = async () => {
    setReordering(true);
    try {
      const res = await api.post(`/api/orders/${order._id}/reorder`, {});
      showToast(res.pesan || 'Pesanan ulang berhasil dibuat!');
      navigate(`/member/bayar/${res.data._id}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setReordering(false);
    }
  };

  const handleWeightConfirm = async (decision) => {
    setConfirmingWeight(true);
    try {
      const res = await api.put(`/api/orders/${order._id}/weight-confirm`, { decision });
      setOrder(res.data);
      showToast(res.pesan);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setConfirmingWeight(false);
    }
  };

  if (loading) return <div className="surface-card" style={{ padding: 24 }}>Memuat detail pesanan...</div>;
  if (!order) return <div className="surface-card" style={{ padding: 24 }}>Pesanan tidak ditemukan.</div>;

  const canCancelOrDelete =
    ['menunggu_jemput', 'antrean_cuci', 'dibatalkan'].includes(order.status) && order.paymentStatus !== 'lunas';

  return (
    <PageTransition>
      <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <Link to="/member/pesanan" className="btn btn-ghost btn-sm">
            <ArrowLeft size={15} /> Kembali ke Daftar Pesanan
          </Link>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <SpringButton className="btn btn-secondary btn-sm" onClick={() => window.print()}>
              <Printer size={15} /> Cetak Struk
            </SpringButton>
            <SpringButton className="btn btn-soft btn-sm" disabled={reordering} onClick={handleReorder}>
              <RefreshCw size={15} /> {reordering ? 'Membuat...' : 'Pesan Lagi'}
            </SpringButton>
            <SpringButton className="btn btn-secondary btn-sm" onClick={() => setComplaintOpen(true)}>
              <ShieldAlert size={15} /> Komplain / Garansi
            </SpringButton>
            <Link to={`/member/chat?orderId=${order._id}`}>
              <SpringButton className="btn btn-soft btn-sm">
                <MessageCircle size={15} /> Chat Outlet
              </SpringButton>
            </Link>
            {order.paymentStatus !== 'lunas' && order.status !== 'dibatalkan' && (
              <Link to={`/member/bayar/${order._id}`}>
                <SpringButton className="btn btn-terracotta btn-sm">
                  <CreditCard size={15} /> Bayar Sekarang
                </SpringButton>
              </Link>
            )}
          </div>
        </div>

        {/* Payment Expired Alert Banner */}
        {order.paymentStatus === 'kadaluarsa' && order.status !== 'dibatalkan' && (
          <div className="surface-card no-print" style={{ padding: 18, borderColor: 'var(--status-danger)', borderWidth: 1.8, background: '#FFF7F6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={20} color="var(--status-danger)" />
              <div>
                <div style={{ fontWeight: 800, color: 'var(--status-danger)', fontSize: 14.5 }}>Waktu Pembayaran Telah Habis (Kedaluwarsa)</div>
                <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                  Buat kode QRIS / Virtual Account baru atau ganti ke COD agar pesanan dapat segera diproses.
                </div>
              </div>
            </div>
            <Link to={`/member/bayar/${order._id}`}>
              <SpringButton className="btn btn-primary btn-sm">
                <CreditCard size={15} /> Buat Tagihan Baru
              </SpringButton>
            </Link>
          </div>
        )}

        {/* Weight Adjustment Confirmation Banner */}
        {order.weightAdjustment?.status === 'pending' && (
          <div className="surface-card no-print" style={{ padding: 18, borderColor: 'var(--accent-terracotta)', borderWidth: 1.8, background: '#FFF7F2', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--accent-terracotta)' }}>
              <Scale size={18} /> Konfirmasi Penyesuaian Berat Timbangan
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              {order.weightAdjustment.note} Total berubah dari{' '}
              <strong className="tabular">{formatRupiah(order.weightAdjustment.originalTotal)}</strong> menjadi{' '}
              <strong className="tabular" style={{ color: 'var(--brand-primary)' }}>{formatRupiah(order.weightAdjustment.revisedTotal)}</strong>.
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <SpringButton className="btn btn-primary btn-sm" disabled={confirmingWeight} onClick={() => handleWeightConfirm('approve')}>
                Setujui Total Baru
              </SpringButton>
              <SpringButton className="btn btn-secondary btn-sm" disabled={confirmingWeight} onClick={() => handleWeightConfirm('reject')}>
                Minta Cek Ulang
              </SpringButton>
            </div>
          </div>
        )}

        {/* Printable Digital Receipt with Scannable QR Ticket Code */}
        <div className="surface-card receipt-printable" style={{ padding: 24 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, paddingBottom: 16, borderBottom: '1px dashed var(--border-strong)' }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand-primary)', textTransform: 'uppercase' }}>
                Struk Digital · {order.outletName || 'LaundryKu Kesambi'}
              </div>
              <h1 style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800 }}>{order.ticketCode}</h1>
              <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4 }}>
                {order.customerName} · {order.customerPhone}
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                Dibuat: {formatDateTime(order.createdAt)}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                <OrderStatusBadge status={order.status} />
                <PaymentStatusBadge status={order.paymentStatus} />
              </div>
              {order.paymentStatus === 'menunggu_pembayaran' && order.payment?.expiredAt && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, color: 'var(--accent-terracotta)', marginTop: 8 }}>
                  <Clock size={13} /> Batas bayar s/d {formatDateTime(order.payment.expiredAt)} WIB
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: 10, borderRadius: 16, background: '#fff', border: '1px solid var(--border-hairline)' }}>
              <QRCodeSVG
                value={`LAUNDRYKU:${order.ticketCode}`}
                size={84}
                bgColor="#FFFFFF"
                fgColor="#11181C"
                level="M"
              />
              <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--ink-muted)', letterSpacing: '0.06em' }}>
                QR TIKET OUTLET
              </span>
            </div>
          </div>

          <div style={{ padding: '16px 0', borderBottom: '1px dashed var(--border-strong)' }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Rincian Item</div>
            {order.items.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 14 }}>
                <span>
                  {item.serviceName}{' '}
                  <span style={{ color: 'var(--ink-muted)' }}>
                    ({item.qty} {item.unit} × {formatRupiah(item.price)})
                  </span>
                </span>
                <strong className="tabular">{formatRupiah(item.subtotal)}</strong>
              </div>
            ))}
            {(order.addons || []).length > 0 && (
              <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border-hairline)' }}>
                {order.addons.map((a, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
                    <span>Tambahan: {a.name}</span>
                    <strong className="tabular">+{formatRupiah(a.price)}</strong>
                  </div>
                ))}
              </div>
            )}
            {order.actualWeightKg && (
              <div style={{ marginTop: 8, fontSize: 12.5, color: 'var(--brand-primary)', fontWeight: 600 }}>
                Berat timbang aktual di outlet: {order.actualWeightKg} kg
              </div>
            )}
          </div>

          <div style={{ padding: '14px 0', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--ink-secondary)' }}>Subtotal</span>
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
            {order.paymentFee > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-secondary)' }}>Biaya Layanan ({order.payment?.channelLabel})</span>
                <span className="tabular">{formatRupiah(order.paymentFee)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid var(--border-hairline)', fontSize: 17, fontWeight: 800 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <span>Total Akhir</span>
                {order.payment?.channel && <PaymentLogo channel={order.payment.channel} size="sm" />}
              </div>
              <span className="tabular" style={{ color: 'var(--brand-primary)' }}>{formatRupiah(order.grandTotal || order.totalAmount)}</span>
            </div>
          </div>

          <div style={{ marginTop: 12, padding: 14, borderRadius: 14, background: 'var(--bg-subtle)', fontSize: 13, color: 'var(--ink-secondary)' }}>
            <div><strong>Alamat Jemput:</strong> {order.pickupAddress || 'Antar Sendiri ke Outlet'}</div>
            {order.pickupLat && order.pickupLng && (
              <div style={{ marginTop: 4, fontSize: 12, color: 'var(--brand-primary)', fontWeight: 600 }}>
                Koordinat Peta: {order.pickupLat}, {order.pickupLng}
              </div>
            )}
            <div style={{ marginTop: 4 }}><strong>Jadwal Slot:</strong> {order.pickupSlot}</div>
            {order.courierName && <div style={{ marginTop: 4 }}><strong>Kurir Bertugas:</strong> {order.courierName}</div>}
            {order.notes && <div style={{ marginTop: 4 }}><strong>Catatan:</strong> {order.notes}</div>}
          </div>
        </div>

        {/* Status Timeline */}
        <div className="surface-card-sm no-print" style={{ padding: 22 }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 800 }}>Riwayat Proses Cucian</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {(order.statusHistory || []).slice().reverse().map((h, i) => (
              <div key={i} style={{ display: 'flex', gap: 12 }}>
                <CheckCircle2 size={18} color={i === 0 ? 'var(--brand-primary)' : 'var(--ink-muted)'} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{h.label}</div>
                  {h.note && <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>{h.note}</div>}
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{formatDateTime(h.at)} · {h.actorName}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Review Widget for Completed Orders */}
        {order.status === 'selesai' && (
          <div className="surface-card-sm no-print" style={{ padding: 22 }}>
            <h2 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 800 }}>Ulasan Layanan</h2>
            {order.review ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', gap: 4 }}>
                  {Array.from({ length: order.review.rating }).map((_, idx) => (
                    <Star key={idx} size={18} fill="#D99B26" color="#D99B26" />
                  ))}
                </div>
                <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-secondary)' }}>“{order.review.comment}”</p>
                {order.review.adminReply && (
                  <div style={{ padding: '10px 14px', borderRadius: 14, background: 'var(--brand-tint)', fontSize: 13 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, color: 'var(--brand-primary)', fontSize: 12, marginBottom: 3 }}>
                      <MessageSquareText size={14} /> Balasan Outlet LaundryKu
                    </div>
                    {order.review.adminReply}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleReview} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}
                      aria-label={`Beri ${n} bintang`}
                    >
                      <Star size={26} fill={n <= rating ? '#D99B26' : 'none'} color="#D99B26" />
                    </button>
                  ))}
                </div>
                <textarea
                  className="field-textarea"
                  rows={2}
                  placeholder="Ceritakan pengalaman Anda dengan kualitas cuci & kurir LaundryKu..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <div>
                  <SpringButton type="submit" className="btn btn-primary btn-sm" disabled={submittingReview}>
                    {submittingReview ? 'Mengirim...' : 'Kirim Ulasan'}
                  </SpringButton>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Cancel / Delete Controls */}
        {canCancelOrDelete && (
          <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {order.status !== 'dibatalkan' && (
              <SpringButton className="btn btn-secondary btn-sm" onClick={handleCancel}>
                <XCircle size={15} /> Batalkan Pesanan
              </SpringButton>
            )}
            <SpringButton className="btn btn-danger btn-sm" onClick={handleDelete}>
              <Trash2 size={15} /> Hapus Pesanan
            </SpringButton>
          </div>
        )}

        {/* Complaint / Warranty BottomSheetModal */}
        <BottomSheetModal
          open={complaintOpen}
          onClose={() => setComplaintOpen(false)}
          title="Ajukan Komplain / Garansi Cuci Ulang"
          subtitle={`Pesanan ${order.ticketCode} · Tim outlet segera menindaklanjuti dalam 1×24 jam.`}
        >
          <form onSubmit={handleComplaint} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Judul Kendala</label>
              <input
                className="field-input"
                required
                value={complaintSubject}
                onChange={(e) => setComplaintSubject(e.target.value)}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Uraian Detail</label>
              <textarea
                className="field-textarea"
                rows={3}
                required
                placeholder="Jelaskan bagian pakaian yang perlu dicuci ulang atau kendala lainnya..."
                value={complaintDesc}
                onChange={(e) => setComplaintDesc(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <SpringButton type="submit" className="btn btn-primary btn-block" disabled={submittingComplaint}>
                {submittingComplaint ? 'Mengirim Tiket...' : 'Kirim Tiket Garansi'}
              </SpringButton>
            </div>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}
