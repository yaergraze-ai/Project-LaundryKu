import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Plus,
  Minus,
  Truck,
  Store,
  Tag,
  Check,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  PageTransition,
  SegmentedControl,
  SpringButton,
  SPRING_GENTLE,
} from '../../components/MotionPrimitives.jsx';
import { PaymentLogo, QrisEwalletStrip } from '../../components/PaymentLogo.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  CATEGORY_LABELS,
  calculateClientPaymentFee,
  formatRupiah,
} from '../../lib/format.js';

const PICKUP_SLOTS = [
  'Hari ini · 09:00 – 11:00 WIB',
  'Hari ini · 13:00 – 15:00 WIB',
  'Hari ini · 16:00 – 18:00 WIB',
  'Besok · 08:00 – 10:00 WIB',
  'Besok · 10:00 – 12:00 WIB',
];

export function OrderWizardPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [services, setServices] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [channelsData, setChannelsData] = useState({ channels: [], cod: null });
  const [category, setCategory] = useState('all');

  const [cart, setCart] = useState({}); // serviceId -> qty
  const [pickupType, setPickupType] = useState('pickup_courier');
  const [deliveryType, setDeliveryType] = useState('deliver_courier');
  const [pickupAddress, setPickupAddress] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pickupSlot, setPickupSlot] = useState(PICKUP_SLOTS[0]);
  const [notes, setNotes] = useState('');

  const [voucherInput, setVoucherInput] = useState(searchParams.get('voucher') || '');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [selectedChannel, setSelectedChannel] = useState('qris');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const defAddr = user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0];
    if (defAddr && !pickupAddress) {
      setPickupAddress(defAddr.fullAddress);
      setDeliveryAddress(defAddr.fullAddress);
    }
  }, [user]);

  useEffect(() => {
    Promise.all([
      api.get('/api/services').then((r) => {
        const list = r.data || [];
        setServices(list);
        const pre = searchParams.get('serviceId');
        if (pre && list.some((s) => s._id === pre)) {
          setCart({ [pre]: 2 });
        }
      }),
      api.get('/api/vouchers').then((r) => setVouchers(r.data || [])),
      api.get('/api/payments/channels').then((r) => setChannelsData(r.data || { channels: [], cod: null })),
    ]).catch(() => {});
  }, [searchParams]);

  const updateQty = (svc, delta) => {
    setCart((prev) => {
      const current = Number(prev[svc._id] || 0);
      const stepAmt = svc.unit === 'kg' ? 1 : 1;
      const next = Math.max(0, Number((current + delta * stepAmt).toFixed(1)));
      const copy = { ...prev };
      if (next <= 0) delete copy[svc._id];
      else copy[svc._id] = next;
      return copy;
    });
  };

  const selectedItems = useMemo(() => {
    return Object.entries(cart)
      .map(([serviceId, qty]) => {
        const svc = services.find((s) => s._id === serviceId);
        if (!svc) return null;
        return { serviceId, svc, qty, subtotal: Math.round(svc.price * qty) };
      })
      .filter(Boolean);
  }, [cart, services]);

  const subtotal = useMemo(() => selectedItems.reduce((sum, i) => sum + i.subtotal, 0), [selectedItems]);
  useEffect(() => {
    setAppliedVoucher(null);
  }, [subtotal]);
  const deliveryFee = useMemo(() => {
    if (subtotal >= 50000) return 0;
    return (pickupType === 'pickup_courier' ? 5000 : 0) + (deliveryType === 'deliver_courier' ? 5000 : 0);
  }, [subtotal, pickupType, deliveryType]);
  const discountAmount = appliedVoucher?.discountAmount || 0;
  const totalAmount = Math.max(0, subtotal + deliveryFee - discountAmount);
  const paymentFee = calculateClientPaymentFee(selectedChannel, totalAmount);
  const grandTotal = totalAmount + paymentFee;

  const validateVoucher = async (codeOverride) => {
    const code = (codeOverride ?? voucherInput).trim().toUpperCase();
    if (!code) {
      setAppliedVoucher(null);
      return;
    }
    try {
      const res = await api.post('/api/vouchers/validate', { code, subtotal });
      setVoucherInput(code);
      setAppliedVoucher(res.data);
      showToast(res.pesan);
    } catch (err) {
      setAppliedVoucher(null);
      showToast(err.message, 'error');
    }
  };

  const handleCheckout = async () => {
    if (selectedItems.length === 0) {
      showToast('Pilih minimal 1 layanan terlebih dahulu.', 'error');
      setStep(1);
      return;
    }
    if ((pickupType === 'pickup_courier' || deliveryType === 'deliver_courier') && !pickupAddress.trim()) {
      showToast('Alamat penjemputan/pengantaran wajib diisi untuk layanan kurir.', 'error');
      setStep(2);
      return;
    }
    setSubmitting(true);
    try {
      const orderRes = await api.post('/api/orders', {
        items: selectedItems.map((i) => ({ serviceId: i.serviceId, qty: i.qty })),
        pickupType,
        deliveryType,
        pickupAddress,
        deliveryAddress: deliveryAddress || pickupAddress,
        pickupSlot,
        notes,
        voucherCode: appliedVoucher?.code || undefined,
      });
      const order = orderRes.data;

      // Immediately initiate chosen payment channel (14 Midtrans channels or COD)
      try {
        await api.post(`/api/payments/orders/${order._id}/pay`, { channel: selectedChannel });
      } catch (payErr) {
        showToast(payErr.message || 'Pesanan dibuat. Anda dapat memilih metode bayar di halaman pembayaran.', 'info');
      }

      if (selectedChannel === 'cod') {
        showToast(`Pesanan ${order.ticketCode} berhasil dibuat (Bayar di Tempat / COD).`);
        navigate(`/member/pesanan/${order._id}`);
      } else {
        showToast(`Pesanan ${order.ticketCode} dibuat! Selesaikan pembayaran Anda.`);
        navigate(`/member/bayar/${order._id}`);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredServices = services.filter((s) => category === 'all' || s.category === category);
  const catOptions = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label }));

  const groupedChannels = useMemo(() => {
    const ch = channelsData.channels || [];
    return [
      { title: 'QRIS Instan (DANA, GoPay, OVO, ShopeePay, M-Banking)', items: ch.filter((c) => c.category === 'qris') },
      { title: 'Dompet Digital (E-Wallet)', items: ch.filter((c) => c.category === 'ewallet') },
      { title: 'Transfer Virtual Account Bank', items: ch.filter((c) => c.category === 'va') },
      { title: 'Gerai Retail (Alfamart / Indomaret)', items: ch.filter((c) => c.category === 'retail') },
      { title: 'PayLater / Cicilan', items: ch.filter((c) => c.category === 'paylater') },
      {
        title: 'Bayar di Tempat (COD / Tunai)',
        items: channelsData.cod ? [channelsData.cod] : [],
      },
    ].filter((g) => g.items.length > 0);
  }, [channelsData]);

  return (
    <PageTransition>
      <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Header & Stepper */}
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Pesan Laundry</h1>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginTop: 14 }}>
            {[
              [1, 'Layanan'],
              [2, 'Jemput & Antar'],
              [3, 'Voucher'],
              [4, 'Pembayaran'],
            ].map(([n, label]) => {
              const active = step === n;
              const done = step > n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    if (n === 1 || selectedItems.length > 0) setStep(n);
                  }}
                  style={{
                    border: 'none',
                    borderRadius: 14,
                    padding: '10px 10px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    background: active ? 'var(--brand-primary)' : done ? 'var(--brand-tint)' : 'var(--bg-surface)',
                    color: active ? '#fff' : done ? 'var(--brand-primary)' : 'var(--ink-muted)',
                    fontWeight: 700,
                    fontSize: 12.5,
                    boxShadow: 'var(--shadow-xs)',
                  }}
                >
                  <div>Langkah {n}</div>
                  <div style={{ fontSize: 13, marginTop: 2 }}>{label}</div>
                </button>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {/* STEP 1: SELECT SERVICES */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={SPRING_GENTLE}
              style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              <SegmentedControl options={catOptions} value={category} onChange={setCategory} layoutId="wiz-cat" />

              <div className="grid-2">
                {filteredServices.map((svc) => {
                  const qty = cart[svc._id] || 0;
                  return (
                    <div
                      key={svc._id}
                      className="surface-card-sm"
                      style={{
                        padding: 16,
                        display: 'flex',
                        gap: 14,
                        alignItems: 'center',
                        borderColor: qty > 0 ? 'var(--brand-primary)' : undefined,
                        background: qty > 0 ? '#FAFDFC' : 'var(--bg-surface)',
                      }}
                    >
                      <img
                        src={`/images/${svc.imageKey || 'service-express-shirt.jpg'}`}
                        alt={svc.name}
                        style={{ width: 68, height: 68, borderRadius: 14, objectFit: 'cover', flexShrink: 0 }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 15 }}>{svc.name}</div>
                        <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{svc.etaHours} jam · per {svc.unit}</div>
                        <div className="tabular" style={{ fontSize: 15, fontWeight: 800, color: 'var(--brand-primary)', marginTop: 4 }}>
                          {formatRupiah(svc.price)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {qty > 0 ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ padding: 7 }}
                              onClick={() => updateQty(svc, -1)}
                              aria-label={`Kurangi ${svc.name}`}
                            >
                              <Minus size={14} />
                            </button>
                            <span className="tabular" style={{ minWidth: 24, textAlign: 'center', fontWeight: 800 }}>
                              {qty}
                            </span>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              style={{ padding: 7 }}
                              onClick={() => updateQty(svc, 1)}
                              aria-label={`Tambah ${svc.name}`}
                            >
                              <Plus size={14} />
                            </button>
                          </>
                        ) : (
                          <SpringButton className="btn btn-soft btn-sm" onClick={() => updateQty(svc, 1)}>
                            <Plus size={14} /> Pilih
                          </SpringButton>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 2: PICKUP & DELIVERY */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={SPRING_GENTLE}
              className="surface-card"
              style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}
            >
              <div className="grid-2">
                <div>
                  <div className="field-label" style={{ marginBottom: 8 }}>Metode Penyerahan Cucian</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[
                      ['pickup_courier', 'Jemput Kurir ke Rumah', 'Rp 5.000 (Gratis ≥ Rp 50rb)', Truck],
                      ['dropoff', 'Antar Sendiri ke Outlet', 'Gratis · Langsung Antrean Cuci', Store],
                    ].map(([val, title, desc, Icon]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setPickupType(val)}
                        className="surface-card-sm"
                        style={{
                          padding: 14,
                          textAlign: 'left',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          borderColor: pickupType === val ? 'var(--brand-primary)' : undefined,
                          background: pickupType === val ? 'var(--brand-tint)' : 'var(--bg-surface)',
                        }}
                      >
                        <Icon size={20} color="var(--brand-primary)" />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>{title}</div>
                          <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>{desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="field-label" style={{ marginBottom: 8 }}>Metode Pengembalian</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[
                      ['deliver_courier', 'Antar Kurir ke Rumah', 'Rp 5.000 (Gratis ≥ Rp 50rb)', Truck],
                      ['self_pickup', 'Ambil Sendiri di Outlet', 'Gratis · Jl. Kesambi No. 18', Store],
                    ].map(([val, title, desc, Icon]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setDeliveryType(val)}
                        className="surface-card-sm"
                        style={{
                          padding: 14,
                          textAlign: 'left',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          borderColor: deliveryType === val ? 'var(--brand-primary)' : undefined,
                          background: deliveryType === val ? 'var(--brand-tint)' : 'var(--bg-surface)',
                        }}
                      >
                        <Icon size={20} color="var(--brand-primary)" />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>{title}</div>
                          <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>{desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {(user?.addresses || []).length > 0 && (
                <div>
                  <div className="field-label" style={{ marginBottom: 8 }}>Pilih Alamat Tersimpan</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {user.addresses.map((addr) => (
                      <button
                        key={addr._id}
                        type="button"
                        className={`btn btn-sm ${pickupAddress === addr.fullAddress ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => {
                          setPickupAddress(addr.fullAddress);
                          setDeliveryAddress(addr.fullAddress);
                        }}
                      >
                        {addr.label}: {addr.fullAddress.slice(0, 28)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(pickupType === 'pickup_courier' || deliveryType === 'deliver_courier') && (
                <div className="grid-2">
                  <div className="field-group">
                    <label className="field-label">
                      {pickupType === 'pickup_courier' ? 'Alamat Penjemputan & Pengantaran' : 'Alamat Pengantaran Kurir'}
                    </label>
                    <textarea
                      className="field-textarea"
                      rows={2}
                      placeholder="Jl. Kesambi No. 18, patokan rumah pagar putih..."
                      value={pickupAddress}
                      onChange={(e) => {
                        setPickupAddress(e.target.value);
                        setDeliveryAddress(e.target.value);
                      }}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Jadwal Slot Kurir</label>
                    <select className="field-select" value={pickupSlot} onChange={(e) => setPickupSlot(e.target.value)}>
                      {PICKUP_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="field-group">
                <label className="field-label">Catatan Khusus untuk Staf / Kurir (Opsional)</label>
                <input
                  className="field-input"
                  placeholder="Contoh: pisahkan baju putih, parfum lembut non-alkohol"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </motion.div>
          )}

          {/* STEP 3: VOUCHER */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={SPRING_GENTLE}
              className="surface-card"
              style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Gunakan Kode Voucher</h2>
                <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
                  Subtotal layanan saat ini: <strong className="tabular">{formatRupiah(subtotal)}</strong>
                </p>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <input
                  className="field-input"
                  style={{ flex: '1 1 200px', textTransform: 'uppercase', fontWeight: 700 }}
                  placeholder="Masukkan kode promo (misal HEMAT20)"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value)}
                />
                <SpringButton className="btn btn-primary" onClick={() => validateVoucher()}>
                  <Tag size={15} /> Terapkan
                </SpringButton>
                {appliedVoucher && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setAppliedVoucher(null);
                      setVoucherInput('');
                    }}
                  >
                    Hapus
                  </button>
                )}
              </div>

              {appliedVoucher && (
                <div style={{ padding: 14, borderRadius: 14, background: 'var(--status-success-bg)', color: 'var(--status-success)', fontWeight: 700, fontSize: 14 }}>
                  ✓ Voucher {appliedVoucher.code} aktif — Hemat {formatRupiah(appliedVoucher.discountAmount)}!
                </div>
              )}

              <div className="grid-3">
                {vouchers.map((v) => {
                  const eligible = subtotal >= v.minOrder;
                  return (
                    <div key={v._id} className="surface-card-sm" style={{ padding: 14, opacity: eligible ? 1 : 0.65 }}>
                      <div style={{ fontWeight: 800, color: 'var(--brand-primary)' }}>{v.code}</div>
                      <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>{v.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 4 }}>
                        Min. belanja {formatRupiah(v.minOrder)}
                      </div>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm btn-block"
                        style={{ marginTop: 10 }}
                        disabled={!eligible}
                        onClick={() => validateVoucher(v.code)}
                      >
                        {eligible ? 'Gunakan Voucher' : 'Subtotal Belum Cukup'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 4: FINTECH PAYMENT SELECTOR WITH REAL LOGOS & TRANSPARENT FEES */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={SPRING_GENTLE}
              style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
            >
              <div className="surface-card" style={{ padding: 22 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Pilih Metode Pembayaran</h2>
                    <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
                      Biaya layanan ditampilkan transparan sesuai standar gerbang pembayaran Midtrans.
                    </p>
                  </div>
                  <span className="badge badge-teal">
                    <ShieldCheck size={13} /> Terenkripsi Midtrans
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  {groupedChannels.map((group) => (
                    <div key={group.title}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                        {group.title}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {group.items.map((ch) => {
                          const selected = selectedChannel === ch.id;
                          const fee = calculateClientPaymentFee(ch.id, totalAmount);
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => setSelectedChannel(ch.id)}
                              className="surface-card-sm"
                              style={{
                                width: '100%',
                                padding: '13px 15px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 12,
                                textAlign: 'left',
                                cursor: 'pointer',
                                borderWidth: selected ? 2 : 1,
                                borderColor: selected ? 'var(--brand-primary)' : 'var(--border-hairline)',
                                background: selected ? '#F2F9F7' : 'var(--bg-surface)',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                                <PaymentLogo channel={ch.id} />
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink-primary)' }}>{ch.label}</div>
                                  {ch.id === 'qris' ? (
                                    <div style={{ marginTop: 6 }}>
                                      <QrisEwalletStrip />
                                    </div>
                                  ) : (
                                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>{ch.badge}</div>
                                  )}
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Biaya Admin</div>
                                  <div className="tabular" style={{ fontSize: 13, fontWeight: 800, color: fee === 0 ? 'var(--status-success)' : 'var(--ink-primary)' }}>
                                    {fee === 0 ? 'Gratis' : `+${formatRupiah(fee)}`}
                                  </div>
                                </div>
                                <div
                                  style={{
                                    width: 22,
                                    height: 22,
                                    borderRadius: 99,
                                    border: selected ? 'none' : '2px solid var(--border-strong)',
                                    background: selected ? 'var(--brand-primary)' : 'transparent',
                                    color: '#fff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  {selected && <Check size={13} strokeWidth={3} />}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sticky Live Pricing Summary Bar */}
        <div className="surface-card" style={{ padding: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, paddingBottom: 14, borderBottom: '1px solid var(--border-hairline)', fontSize: 13.5 }}>
            <div>
              <div style={{ color: 'var(--ink-muted)', fontSize: 12 }}>Subtotal Layanan</div>
              <strong className="tabular">{formatRupiah(subtotal)}</strong>
            </div>
            <div>
              <div style={{ color: 'var(--ink-muted)', fontSize: 12 }}>Ongkir Jemput-Antar</div>
              <strong className="tabular" style={{ color: deliveryFee === 0 ? 'var(--status-success)' : undefined }}>
                {deliveryFee === 0 ? 'GRATIS' : formatRupiah(deliveryFee)}
              </strong>
            </div>
            {discountAmount > 0 && (
              <div>
                <div style={{ color: 'var(--ink-muted)', fontSize: 12 }}>Diskon Voucher</div>
                <strong className="tabular" style={{ color: 'var(--status-success)' }}>-{formatRupiah(discountAmount)}</strong>
              </div>
            )}
            {step === 4 && (
              <div>
                <div style={{ color: 'var(--ink-muted)', fontSize: 12 }}>Biaya Layanan</div>
                <strong className="tabular">{paymentFee === 0 ? 'Gratis' : formatRupiah(paymentFee)}</strong>
              </div>
            )}
          </div>

          <div style={{ paddingTop: 14, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}>
                {step === 4 ? 'Total Pembayaran Akhir' : 'Estimasi Tagihan'}
              </div>
              <div className="tabular" style={{ fontSize: 24, fontWeight: 800, color: 'var(--brand-primary)' }}>
                {formatRupiah(step === 4 ? grandTotal : totalAmount)}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              {step > 1 && (
                <SpringButton className="btn btn-secondary" onClick={() => setStep((s) => s - 1)}>
                  <ArrowLeft size={16} /> Kembali
                </SpringButton>
              )}
              {step < 4 ? (
                <SpringButton
                  className="btn btn-primary"
                  disabled={selectedItems.length === 0}
                  onClick={() => setStep((s) => s + 1)}
                >
                  Lanjut <ArrowRight size={16} />
                </SpringButton>
              ) : (
                <SpringButton className="btn btn-primary btn-lg" disabled={submitting} onClick={handleCheckout}>
                  <Sparkles size={16} />
                  {submitting ? 'Membuat Tagihan...' : selectedChannel === 'cod' ? 'Buat Pesanan COD' : 'Buat & Bayar Sekarang'}
                </SpringButton>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
