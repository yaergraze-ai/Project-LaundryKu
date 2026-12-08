import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Sparkles,
  MapPin,
  Clock,
} from 'lucide-react';
import {
  PageTransition,
  SegmentedControl,
  SpringButton,
  SPRING_GENTLE,
  SPRING_SNAPPY,
} from '../../components/MotionPrimitives.jsx';
import { PaymentLogo, QrisEwalletStrip } from '../../components/PaymentLogo.jsx';
import { MapPicker } from '../../components/MapPicker.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  CATEGORY_LABELS,
  computeFeeFromChannel,
  formatRupiah,
  formatVoucherExpiry,
} from '../../lib/format.js';

const PICKUP_SLOTS = [
  'Hari ini · 10:00 – 12:00 WIB',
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
  const [addonsCatalog, setAddonsCatalog] = useState([]);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [outlets, setOutlets] = useState([]);
  const [selectedOutletId, setSelectedOutletId] = useState('');
  const [vouchers, setVouchers] = useState([]);
  const [channelsData, setChannelsData] = useState({ channels: [], cod: null });
  const [category, setCategory] = useState('all');

  const [cart, setCart] = useState({});
  const [pickupType, setPickupType] = useState('pickup_courier');
  const [deliveryType, setDeliveryType] = useState('deliver_courier');
  const [pickupAddress, setPickupAddress] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pickupCoords, setPickupCoords] = useState({ lat: -6.732023, lng: 108.552316 });
  const [pickupSlot, setPickupSlot] = useState(PICKUP_SLOTS[0]);
  const [notes, setNotes] = useState('');

  const [voucherInput, setVoucherInput] = useState(searchParams.get('voucher') || '');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const autoVoucherAppliedRef = useRef(false);
  const [selectedChannel, setSelectedChannel] = useState('qris');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const defAddr = user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0];
    if (defAddr && !pickupAddress) {
      setPickupAddress(defAddr.fullAddress);
      setDeliveryAddress(defAddr.fullAddress);
      if (defAddr.lat && defAddr.lng) {
        setPickupCoords({ lat: defAddr.lat, lng: defAddr.lng });
      }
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
      api.get('/api/orders/addons').then((r) => setAddonsCatalog(r.data || [])),
      api.get('/api/outlets').then((r) => {
        const list = r.data || [];
        setOutlets(list);
        if (list[0]?._id && list[0]._id !== 'default-kesambi') setSelectedOutletId(list[0]._id);
      }),
    ]).catch((err) => showToast(err.message || 'Gagal memuat data layanan.', 'error'));
  }, [searchParams, showToast]);

  const updateQty = (svc, delta) => {
    setCart((prev) => {
      const current = Number(prev[svc._id] || 0);
      const next = Math.max(0, Number((current + delta).toFixed(1)));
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

  const toggleAddon = (code) => {
    setSelectedAddons((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  };

  const selectedAddonObjs = useMemo(
    () => addonsCatalog.filter((a) => selectedAddons.includes(a.code)),
    [addonsCatalog, selectedAddons]
  );
  const addonsTotal = useMemo(() => selectedAddonObjs.reduce((s, a) => s + a.price, 0), [selectedAddonObjs]);
  const subtotal = useMemo(
    () => selectedItems.reduce((sum, i) => sum + i.subtotal, 0) + addonsTotal,
    [selectedItems, addonsTotal]
  );
  useEffect(() => {
    setAppliedVoucher(null);
  }, [subtotal]);

  const deliveryFee = useMemo(() => {
    if (subtotal === 0 || subtotal >= 50000) return 0;
    return (pickupType === 'pickup_courier' ? 5000 : 0) + (deliveryType === 'deliver_courier' ? 5000 : 0);
  }, [subtotal, pickupType, deliveryType]);
  const discountAmount = appliedVoucher?.discountAmount || 0;
  const totalAmount = Math.max(0, subtotal + deliveryFee - discountAmount);
  const allChannels = useMemo(() => {
    return [...(channelsData.channels || []), ...(channelsData.cod ? [channelsData.cod] : [])];
  }, [channelsData]);
  const activeChannelObj = allChannels.find((c) => c.id === selectedChannel);
  const paymentFee = computeFeeFromChannel(activeChannelObj, totalAmount);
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

  useEffect(() => {
    const paramVoucher = searchParams.get('voucher')?.trim().toUpperCase();
    if (step === 3 && paramVoucher && subtotal > 0 && !appliedVoucher && !autoVoucherAppliedRef.current) {
      autoVoucherAppliedRef.current = true;
      api
        .post('/api/vouchers/validate', { code: paramVoucher, subtotal })
        .then((res) => {
          setVoucherInput(paramVoucher);
          setAppliedVoucher(res.data);
          showToast(res.pesan);
        })
        .catch(() => {});
    }
  }, [step, subtotal, appliedVoucher, searchParams, showToast]);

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
        addons: selectedAddons,
        outletId: selectedOutletId || undefined,
        pickupType,
        deliveryType,
        pickupAddress,
        deliveryAddress: deliveryAddress || pickupAddress,
        pickupLat: pickupCoords.lat,
        pickupLng: pickupCoords.lng,
        pickupSlot,
        notes,
        voucherCode: appliedVoucher?.code || undefined,
      });
      const order = orderRes.data;

      let payFailed = false;
      try {
        await api.post(`/api/payments/orders/${order._id}/pay`, { channel: selectedChannel });
      } catch (payErr) {
        payFailed = true;
        showToast(payErr.message || 'Pesanan dibuat. Lanjutkan pembayaran di halaman tagihan.', 'info');
      }

      if (selectedChannel === 'cod') {
        if (!payFailed) showToast(`Pesanan ${order.ticketCode} berhasil dibuat (COD Tunai).`);
        navigate(`/member/pesanan/${order._id}`);
      } else {
        if (!payFailed) showToast(`Pesanan ${order.ticketCode} dibuat! Selesaikan pembayaran Anda.`);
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

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Header + Apple Segmented Step Bar (FigCraft Page 03, 06 & 08) */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'clamp(22px, 3vw, 28px)', fontWeight: 800 }}>Buat Pesanan & Pembayaran</h1>
            <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>Langkah {step} dari 4</div>
          </div>
          <SegmentedControl
            layoutId="wizard-steps-pill"
            value={String(step)}
            onChange={(val) => {
              const n = Number(val);
              if (n === 1 || selectedItems.length > 0) setStep(n);
            }}
            options={[
              { value: '1', label: '1. Layanan' },
              { value: '2', label: '2. Alamat' },
              { value: '3', label: '3. Voucher' },
              { value: '4', label: '4. Pembayaran' },
            ]}
          />
        </div>

        <AnimatePresence mode="wait">
          {/* STEP 1 — SELECT SERVICES (FigCraft Page 03 Clean Pill Stepper Rows) */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={SPRING_GENTLE}
              style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              <SegmentedControl options={catOptions} value={category} onChange={setCategory} layoutId="wiz-cat" />

              <div className="grid-2">
                {filteredServices.map((svc) => {
                  const qty = cart[svc._id] || 0;
                  const active = qty > 0;
                  return (
                    <div
                      key={svc._id}
                      className="surface-card-sm service-step-row"
                      style={{
                        borderWidth: active ? 1.8 : 1,
                        borderColor: active ? 'var(--brand-primary)' : 'var(--border-hairline)',
                        background: active ? '#F5FBF9' : 'var(--bg-surface)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: '1 1 175px' }}>
                        <img
                          src={`/images/${svc.imageKey || 'service-express-shirt.jpg'}`}
                          alt={svc.name}
                          style={{ width: 54, height: 54, borderRadius: 14, objectFit: 'cover', flexShrink: 0 }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 14.5 }}>{svc.name}</div>
                          <div className="tabular" style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                            {svc.etaHours} Jam · <strong style={{ color: 'var(--brand-primary)' }}>{formatRupiah(svc.price)}</strong>/{svc.unit}
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '4px 6px',
                          borderRadius: 999,
                          background: 'var(--bg-subtle)',
                          border: '1px solid var(--border-hairline)',
                          flexShrink: 0,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => updateQty(svc, -1)}
                          disabled={qty === 0}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 99,
                            border: 'none',
                            background: '#fff',
                            color: 'var(--ink-primary)',
                            cursor: qty === 0 ? 'not-allowed' : 'pointer',
                            opacity: qty === 0 ? 0.35 : 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          aria-label={`Kurangi ${svc.name}`}
                        >
                          <Minus size={14} />
                        </button>
                        <span className="tabular" style={{ minWidth: 34, textAlign: 'center', fontWeight: 800, fontSize: 13 }}>
                          {qty} {svc.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(svc, 1)}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 99,
                            border: 'none',
                            background: 'var(--brand-primary)',
                            color: '#fff',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          aria-label={`Tambah ${svc.name}`}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {addonsCatalog.length > 0 && (
                <div className="surface-card-sm" style={{ padding: 16 }}>
                  <div style={{ fontWeight: 800, fontSize: 14.5, marginBottom: 4 }}>Tambahan Perawatan (Opsional)</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginBottom: 10 }}>
                    Pilih parfum khusus, anti-noda, atau kemasan vakum untuk cucian Anda.
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {addonsCatalog.map((a) => {
                      const active = selectedAddons.includes(a.code);
                      return (
                        <button
                          key={a.code}
                          type="button"
                          onClick={() => toggleAddon(a.code)}
                          className={`btn btn-sm ${active ? 'btn-primary' : 'btn-soft'}`}
                        >
                          {active && <Check size={13} />} {a.name} (+{formatRupiah(a.price)})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* STEP 2 — ALAMAT & PENGANTARAN (FigCraft Page 06) */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={SPRING_GENTLE}
              className="surface-card"
              style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}
            >
              {outlets.length > 0 && (
                <div className="field-group">
                  <label className="field-label">Cabang Outlet Tujuan</label>
                  <select className="field-select" value={selectedOutletId} onChange={(e) => setSelectedOutletId(e.target.value)}>
                    {outlets.map((out) => (
                      <option key={out._id} value={out._id === 'default-kesambi' ? '' : out._id}>
                        {out.name} — {out.address}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid-2">
                <div>
                  <div className="field-label" style={{ marginBottom: 8 }}>Metode Penjemputan</div>
                  <SegmentedControl
                    layoutId="pickup-seg"
                    value={pickupType}
                    onChange={setPickupType}
                    options={[
                      { value: 'pickup_courier', label: 'Kurir Jemput (Rp5rb)' },
                      { value: 'dropoff', label: 'Antar Sendiri (Rp0)' },
                    ]}
                  />
                </div>
                <div>
                  <div className="field-label" style={{ marginBottom: 8 }}>Metode Pengembalian</div>
                  <SegmentedControl
                    layoutId="deliver-seg"
                    value={deliveryType}
                    onChange={setDeliveryType}
                    options={[
                      { value: 'deliver_courier', label: 'Kurir Antar (Rp5rb)' },
                      { value: 'self_pickup', label: 'Ambil di Outlet (Rp0)' },
                    ]}
                  />
                </div>
              </div>

              {(user?.addresses || []).length > 0 && (
                <div>
                  <div className="field-label" style={{ marginBottom: 8 }}>Alamat Tersimpan</div>
                  <div className="grid-2">
                    {user.addresses.map((addr) => {
                      const active = pickupAddress === addr.fullAddress;
                      return (
                        <button
                          key={addr._id}
                          type="button"
                          onClick={() => {
                            setPickupAddress(addr.fullAddress);
                            setDeliveryAddress(addr.fullAddress);
                            if (addr.lat && addr.lng) {
                              setPickupCoords({ lat: addr.lat, lng: addr.lng });
                            }
                          }}
                          className="surface-card-sm"
                          style={{
                            padding: 14,
                            textAlign: 'left',
                            cursor: 'pointer',
                            borderWidth: active ? 1.8 : 1,
                            borderColor: active ? 'var(--brand-primary)' : 'var(--border-hairline)',
                            background: active ? '#F5FBF9' : '#fff',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className={`badge ${addr.isDefault ? 'badge-teal' : 'badge-neutral'}`}>{addr.label}</span>
                            <strong style={{ fontSize: 13.5 }}>{addr.recipientName}</strong>
                          </div>
                          <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 6 }}>{addr.fullAddress}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {(pickupType === 'pickup_courier' || deliveryType === 'deliver_courier') && (
                <>
                  <MapPicker
                    lat={pickupCoords.lat}
                    lng={pickupCoords.lng}
                    onChange={({ lat, lng, address }) => {
                      setPickupCoords({ lat, lng });
                      if (address) {
                        setPickupAddress(address);
                        setDeliveryAddress(address);
                      }
                    }}
                  />
                  <div className="grid-2">
                    <div className="field-group">
                      <label className="field-label">Alamat Penjemputan / Pengantaran</label>
                      <textarea
                        className="field-textarea"
                        rows={2}
                        placeholder="Jl. Kesambi No. 18, Cirebon..."
                        value={pickupAddress}
                        onChange={(e) => {
                          setPickupAddress(e.target.value);
                          setDeliveryAddress(e.target.value);
                        }}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Slot Waktu Kurir</label>
                      <select className="field-select" value={pickupSlot} onChange={(e) => setPickupSlot(e.target.value)}>
                        {PICKUP_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>{slot}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div className="field-group">
                <label className="field-label">Catatan untuk Staf / Kurir (Opsional)</label>
                <input
                  className="field-input"
                  placeholder="Misal: pisahkan pakaian putih, parfum lembut"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </motion.div>
          )}

          {/* STEP 3 — VOUCHER */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={SPRING_GENTLE}
              className="surface-card"
              style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <input
                  className="field-input"
                  style={{ flex: '1 1 200px', textTransform: 'uppercase', fontWeight: 700 }}
                  placeholder="Masukkan kode voucher (misal HEMAT20)"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value)}
                />
                <SpringButton className="btn btn-primary" onClick={() => validateVoucher()}>
                  <Tag size={15} /> Terapkan
                </SpringButton>
                {appliedVoucher && (
                  <button type="button" className="btn btn-ghost" onClick={() => { setAppliedVoucher(null); setVoucherInput(''); }}>
                    Hapus
                  </button>
                )}
              </div>

              {appliedVoucher && (
                <div style={{ padding: 14, borderRadius: 14, background: 'var(--brand-tint)', color: 'var(--brand-primary)', fontWeight: 700, fontSize: 13.5, display: 'flex', justifyContent: 'space-between' }}>
                  <span>✓ {appliedVoucher.code} aktif</span>
                  <span className="tabular">-{formatRupiah(appliedVoucher.discountAmount)}</span>
                </div>
              )}

              <div className="grid-3">
                {vouchers.map((v) => {
                  const eligible = subtotal >= v.minOrder;
                  const rem = v.remainingQuota ?? Math.max(0, (v.quota || 0) - (v.usedCount || 0));
                  const exp = formatVoucherExpiry(v.expiresAt);
                  const isPersonal = Boolean(v.isPersonal || v.ownerId);
                  const benefit =
                    v.discountType === 'percent'
                      ? `Diskon ${v.discountValue}%${v.maxDiscount ? ` (maks ${formatRupiah(v.maxDiscount)})` : ''}`
                      : `Potongan ${formatRupiah(v.discountValue)}`;
                  return (
                    <div
                      key={v._id}
                      className="surface-card-sm"
                      style={{
                        padding: 15,
                        opacity: eligible ? 1 : 0.65,
                        borderColor: isPersonal ? 'var(--brand-primary)' : undefined,
                        background: isPersonal ? '#F5FBF9' : undefined,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 5,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className={`badge ${isPersonal ? 'badge-teal' : 'badge-neutral'}`} style={{ fontSize: 10.5 }}>
                          {isPersonal ? 'Khusus Kamu' : 'Promo Umum'}
                        </span>
                        <span className={`badge ${rem <= 5 ? 'badge-terracotta' : 'badge-info'}`} style={{ fontSize: 10.5 }}>
                          {isPersonal ? `Sisa ${rem}x` : `Sisa ${rem}/${v.quota}`}
                        </span>
                      </div>
                      <div style={{ fontWeight: 800, color: 'var(--brand-primary)', fontSize: 15, marginTop: 2 }}>{v.code}</div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{v.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                        {benefit} · Min. {formatRupiah(v.minOrder)}
                      </div>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 700, color: exp.soon ? 'var(--status-danger)' : 'var(--ink-muted)' }}>
                        <Clock size={12} /> {exp.label}
                      </div>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm btn-block"
                        style={{ marginTop: 'auto', paddingTop: 8 }}
                        disabled={!eligible}
                        onClick={() => validateVoucher(v.code)}
                      >
                        {eligible ? 'Gunakan' : `Kurang ${formatRupiah(v.minOrder - subtotal)}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 4 — FIGCRAFT PAGE 08 2-COLUMN FINTECH PAYMENT SPLIT */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={SPRING_GENTLE}
              className="split-checkout"
            >
              {/* Left Card: 2-Column Payment Channel Selector Grid */}
              <div className="surface-card" style={{ padding: 'clamp(16px, 2.5vw, 24px)' }}>
                <h2 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 800 }}>Pilih Metode Pembayaran</h2>
                <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--ink-muted)' }}>
                  Pilih QRIS, dompet digital, transfer bank, gerai retail, atau bayar tunai di tempat.
                </p>

                {appliedVoucher && (
                  <div style={{ marginBottom: 14, padding: '11px 14px', borderRadius: 14, background: 'var(--bg-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Tag size={14} color="var(--accent-terracotta)" /> {appliedVoucher.code} (Hemat {formatRupiah(appliedVoucher.discountAmount)})
                    </span>
                    <span className="badge badge-teal">Terpasang</span>
                  </div>
                )}

                <div className="grid-2" style={{ gap: 10 }}>
                  {allChannels.map((ch) => {
                    const selected = selectedChannel === ch.id;
                    const fee = computeFeeFromChannel(ch, totalAmount);
                    return (
                      <motion.button
                        key={ch.id}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.97 }}
                        transition={SPRING_SNAPPY}
                        onClick={() => setSelectedChannel(ch.id)}
                        style={{
                          width: '100%',
                          padding: '12px 13px',
                          borderRadius: 16,
                          border: selected ? '2px solid var(--brand-primary)' : '1px solid var(--border-hairline)',
                          background: selected ? '#F3FAF8' : 'var(--bg-subtle)',
                          boxShadow: selected ? '0 10px 24px -10px rgba(21,97,86,0.3)' : 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <PaymentLogo channel={ch.id} size="sm" />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--ink-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {ch.shortLabel || ch.label}
                            </div>
                            <div className="tabular" style={{ fontSize: 11.5, fontWeight: 700, color: fee === 0 ? 'var(--brand-primary)' : 'var(--ink-muted)' }}>
                              {fee === 0 ? 'Gratis' : `+${formatRupiah(fee)}`}
                              {' · '}
                              <span style={{ fontWeight: 600, color: 'var(--ink-muted)' }}>
                                {ch.expiryLabel || (ch.id === 'cod' ? 'Bayar saat antar' : ch.id === 'qris' || ch.id === 'gopay' || ch.id === 'shopeepay' ? '15 menit' : '24 jam')}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 99,
                            border: selected ? 'none' : '1.8px solid var(--border-strong)',
                            background: selected ? 'var(--brand-primary)' : 'transparent',
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {selected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Right Card: Live Apple Wallet Preview + Transparent Fee Breakdown (FigCraft Page 08) */}
              <div className="surface-card" style={{ padding: 'clamp(16px, 2.5vw, 22px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Instruksi & Rincian Tagihan</h2>
                  <span className="badge badge-teal">Rincian</span>
                </div>

                {/* Live Wallet Preview matching selected method */}
                <div
                  className={`wallet-pass ${
                    selectedChannel === 'qris' || selectedChannel === 'cod'
                      ? 'wallet-pass-qris'
                      : selectedChannel === 'alfamart' || selectedChannel === 'indomaret'
                        ? 'wallet-pass-retail'
                        : 'wallet-pass-bca'
                  }`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <PaymentLogo channel={selectedChannel} size="md" onDark />
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 800 }}>{activeChannelObj?.shortLabel || selectedChannel.toUpperCase()}</div>
                      <div style={{ fontSize: 11.5, opacity: 0.84 }}>
                        Biaya Admin {paymentFee === 0 ? 'Gratis' : formatRupiah(paymentFee)}
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: 14 }}>
                    <div style={{ fontSize: 11, opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                      Estimasi Total Tagihan
                    </div>
                    <div className="tabular" style={{ fontSize: 28, fontWeight: 800, marginTop: 2 }}>
                      {formatRupiah(grandTotal)}
                    </div>
                  </div>
                  {selectedChannel === 'qris' && (
                    <div style={{ marginTop: 12 }}>
                      <QrisEwalletStrip onDark />
                    </div>
                  )}
                </div>

                {/* Transparent Breakdown */}
                <div style={{ padding: 14, borderRadius: 16, background: 'var(--bg-subtle)', display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
                  <div style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 2 }}>Rincian Biaya</div>
                  {selectedItems.map((i) => (
                    <div key={i.serviceId} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ color: 'var(--ink-secondary)' }}>{i.svc.name} ({i.qty} {i.svc.unit})</span>
                      <strong className="tabular">{formatRupiah(i.subtotal)}</strong>
                    </div>
                  ))}
                  {selectedAddonObjs.map((a) => (
                    <div key={a.code} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ color: 'var(--ink-secondary)' }}>Tambahan: {a.name}</span>
                      <strong className="tabular">+{formatRupiah(a.price)}</strong>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--ink-secondary)' }}>Ongkir Kurir (≥ Rp50rb Gratis)</span>
                    <strong className="tabular" style={{ color: deliveryFee === 0 ? 'var(--brand-primary)' : undefined }}>
                      {deliveryFee === 0 ? 'Gratis' : formatRupiah(deliveryFee)}
                    </strong>
                  </div>
                  {discountAmount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--accent-terracotta)' }}>
                      <span>Diskon Voucher ({appliedVoucher?.code})</span>
                      <strong className="tabular">-{formatRupiah(discountAmount)}</strong>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--ink-secondary)' }}>Biaya Layanan ({activeChannelObj?.shortLabel})</span>
                    <strong className="tabular">{paymentFee === 0 ? 'Gratis' : `+${formatRupiah(paymentFee)}`}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 9, marginTop: 3, borderTop: '1px solid var(--border-hairline)', fontSize: 16, fontWeight: 800 }}>
                    <span>Total Pembayaran</span>
                    <span className="tabular" style={{ color: 'var(--brand-primary)' }}>{formatRupiah(grandTotal)}</span>
                  </div>
                </div>

                <SpringButton className="btn btn-primary btn-block btn-lg" disabled={submitting} onClick={handleCheckout}>
                  <Sparkles size={16} />
                  {submitting ? 'Membuat Tagihan Midtrans...' : selectedChannel === 'cod' ? `Buat Pesanan COD · ${formatRupiah(grandTotal)}` : `Bayar Sekarang · ${formatRupiah(grandTotal)}`}
                </SpringButton>
                <SpringButton className="btn btn-secondary btn-block btn-sm" onClick={() => setStep(3)}>
                  <ArrowLeft size={14} /> Kembali ke Voucher
                </SpringButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Navigation Bar for Steps 1–3 */}
        {step < 4 && (
          <div className="surface-card" style={{ padding: '16px 20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12.5, color: 'var(--ink-muted)', fontWeight: 600 }}>Estimasi Total ({selectedItems.length} Layanan)</span>
                {subtotal >= 50000 && <span className="badge badge-teal">Gratis Ongkir</span>}
              </div>
              <div className="tabular font-display" style={{ fontSize: 23, fontWeight: 800, color: 'var(--ink-primary)' }}>
                {formatRupiah(totalAmount)}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {step > 1 && (
                <SpringButton className="btn btn-secondary" onClick={() => setStep((s) => s - 1)}>
                  <ArrowLeft size={15} /> Kembali
                </SpringButton>
              )}
              <SpringButton
                className="btn btn-primary"
                disabled={selectedItems.length === 0}
                onClick={() => setStep((s) => s + 1)}
              >
                {step === 1 ? 'Lanjut ke Alamat' : step === 2 ? 'Lanjut ke Voucher' : 'Lanjut ke Pembayaran'}
                <ArrowRight size={15} />
              </SpringButton>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
