import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Sparkles, Calculator, Plus, Minus, Check, Truck } from 'lucide-react';
import { PageTransition, SegmentedControl, SpringButton, EmptyState, AnimatedCard, SkeletonBlock } from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { CATEGORY_LABELS, formatRupiah } from '../../lib/format.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function ServicesPage() {
  const { isAuthenticated } = useAuth();
  const [allServices, setAllServices] = useState([]);
  const [services, setServices] = useState([]);
  const [addons, setAddons] = useState([]);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Public price & shipping estimator (decoupled from filtered catalog)
  const [calcSvcId, setCalcSvcId] = useState('');
  const [calcQty, setCalcQty] = useState(3);
  const [calcAddons, setCalcAddons] = useState([]);
  const [calcPickup, setCalcPickup] = useState('pickup_courier');
  const [calcDelivery, setCalcDelivery] = useState('deliver_courier');
  const [estimate, setEstimate] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 280);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    api
      .get('/api/services')
      .then((res) => {
        const list = res.data || [];
        setAllServices(list);
        if (list[0]) setCalcSvcId((prev) => prev || list[0]._id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (debouncedQuery) params.set('q', debouncedQuery);
    api
      .get(`/api/services?${params.toString()}`)
      .then((res) => setServices(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [category, debouncedQuery]);

  useEffect(() => {
    api.get('/api/orders/addons').then((r) => setAddons(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!calcSvcId) return;
    api
      .post('/api/orders/estimate', {
        items: [{ serviceId: calcSvcId, qty: calcQty }],
        addons: calcAddons,
        pickupType: calcPickup,
        deliveryType: calcDelivery,
      })
      .then((r) => setEstimate(r.data))
      .catch(() => {});
  }, [calcSvcId, calcQty, calcAddons, calcPickup, calcDelivery]);

  const toggleCalcAddon = (code) => {
    setCalcAddons((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  };

  const activeCalcSvc = allServices.find((s) => s._id === calcSvcId);
  const calcStep = activeCalcSvc?.unit === 'kg' ? 0.5 : 1;
  const calcMin = activeCalcSvc?.unit === 'kg' ? 0.5 : 1;

  const catOptions = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label }));

  return (
    <PageTransition>
      <div className="container" style={{ paddingTop: 24, paddingBottom: 40 }}>
        <div style={{ marginBottom: 20 }}>
          <span className="badge badge-teal" style={{ marginBottom: 8 }}>Daftar Harga Resmi</span>
          <h1 style={{ margin: 0, fontSize: 'clamp(26px, 3.6vw, 38px)', fontWeight: 800 }}>
            Layanan & Tarif
          </h1>
          <p style={{ margin: '6px 0 0', color: 'var(--ink-secondary)', fontSize: 14.5 }}>
            Ongkir flat Rp 5.000 per perjalanan, otomatis gratis untuk pesanan mulai Rp 50.000.
          </p>
        </div>

        {/* Public Quick Price & Shipping Estimator */}
        {allServices.length > 0 && (
          <AnimatedCard className="surface-card" style={{ padding: 20, marginBottom: 26 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Calculator size={18} color="var(--brand-primary)" />
              <strong style={{ fontSize: 16 }}>Kalkulator Estimasi Biaya & Ongkir</strong>
            </div>
            <div className="grid-2" style={{ gap: 16, alignItems: 'start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="field-group">
                  <label className="field-label">Pilih Paket Layanan</label>
                  <select
                    className="field-select"
                    value={calcSvcId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const nextSvc = allServices.find((s) => s._id === nextId);
                      setCalcSvcId(nextId);
                      if (nextSvc && nextSvc.unit !== 'kg') {
                        setCalcQty((q) => Math.max(1, Math.round(q)));
                      }
                    }}
                  >
                    {allServices.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name} — {formatRupiah(s.price)}/{s.unit}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-secondary)' }}>Perkiraan Berat / Jumlah:</span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCalcQty((q) => Math.max(calcMin, Number((q - calcStep).toFixed(1))))}>
                      <Minus size={14} />
                    </button>
                    <strong className="tabular" style={{ minWidth: 64, textAlign: 'center' }}>{calcQty} {activeCalcSvc?.unit || ''}</strong>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCalcQty((q) => Number((q + calcStep).toFixed(1)))}>
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setCalcPickup((p) => (p === 'pickup_courier' ? 'dropoff' : 'pickup_courier'))}
                    className={`btn btn-sm ${calcPickup === 'pickup_courier' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ fontSize: 12.5 }}
                    aria-pressed={calcPickup === 'pickup_courier'}
                  >
                    {calcPickup === 'pickup_courier' ? <Check size={14} strokeWidth={2.6} /> : <Truck size={14} />}
                    Jemput Kurir
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalcDelivery((d) => (d === 'deliver_courier' ? 'self_pickup' : 'deliver_courier'))}
                    className={`btn btn-sm ${calcDelivery === 'deliver_courier' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ fontSize: 12.5 }}
                    aria-pressed={calcDelivery === 'deliver_courier'}
                  >
                    {calcDelivery === 'deliver_courier' ? <Check size={14} strokeWidth={2.6} /> : <Truck size={14} />}
                    Antar Kurir
                  </button>
                </div>
                {addons.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {addons.map((a) => {
                      const active = calcAddons.includes(a.code);
                      return (
                        <button
                          key={a.code}
                          type="button"
                          onClick={() => toggleCalcAddon(a.code)}
                          className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                          style={{ fontSize: 12 }}
                          aria-pressed={active}
                        >
                          {active && <Check size={13} strokeWidth={2.6} />}
                          {a.name} (+{formatRupiah(a.price)})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="surface-card-sm" style={{ padding: 16, background: 'var(--bg-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                  <span style={{ color: 'var(--ink-secondary)' }}>Subtotal Layanan & Tambahan</span>
                  <strong className="tabular">{formatRupiah(estimate?.subtotal || 0)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                  <span style={{ color: 'var(--ink-secondary)' }}>Ongkos Jemput-Antar</span>
                  <strong className="tabular" style={{ color: (estimate?.deliveryFee || 0) === 0 ? 'var(--brand-primary)' : undefined }}>
                    {(estimate?.deliveryFee || 0) === 0 ? 'GRATIS' : formatRupiah(estimate.deliveryFee)}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid var(--border-hairline)' }}>
                  <strong style={{ fontSize: 15 }}>Perkiraan Total</strong>
                  <strong className="tabular font-display" style={{ fontSize: 22, color: 'var(--brand-primary)' }}>
                    {formatRupiah(estimate?.totalAmount || 0)}
                  </strong>
                </div>
                <Link to={isAuthenticated ? `/member/pesan?serviceId=${calcSvcId}` : '/daftar'} style={{ marginTop: 4 }}>
                  <SpringButton className="btn btn-primary btn-block btn-sm">Lanjut Pesan Paket Ini</SpringButton>
                </Link>
              </div>
            </div>
          </AnimatedCard>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
          <SegmentedControl options={catOptions} value={category} onChange={setCategory} layoutId="public-svc-cat" />
          <div style={{ position: 'relative', width: 'min(100%, 280px)' }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
            <input
              type="search"
              className="field-input"
              style={{ paddingLeft: 38, borderRadius: 999, background: 'var(--bg-surface)' }}
              placeholder="Cari paket laundry..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="grid-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="surface-card-sm" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <SkeletonBlock height={164} radius={16} />
                <SkeletonBlock height={16} width="72%" />
                <SkeletonBlock height={13} width="92%" />
                <SkeletonBlock height={34} width="46%" radius={99} />
              </div>
            ))}
          </div>
        ) : services.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="Layanan tidak ditemukan"
            description="Coba ubah filter kategori atau kata kunci pencarian Anda."
          />
        ) : (
          <div className="grid-3">
            {services.map((svc, idx) => (
              <AnimatedCard key={svc._id} delay={Math.min(idx * 0.04, 0.2)} hoverable className="service-photo-card card-glow">
                <div className="service-photo-cover" style={{ height: 174 }}>
                  <img src={`/images/${svc.imageKey || 'service-express-shirt.jpg'}`} alt={svc.name} />
                  <div className="service-photo-scrim">
                    <span className="service-eta-chip">{svc.etaHours} Jam · {svc.code}</span>
                    <div className="service-photo-title">{svc.name}</div>
                  </div>
                </div>
                <div style={{ padding: '16px 18px 18px', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)', flex: 1 }}>{svc.description}</p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <div>
                      <span className="tabular font-display" style={{ fontSize: 19, fontWeight: 800, color: 'var(--brand-primary)' }}>
                        {formatRupiah(svc.price)}
                      </span>
                      <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}> / {svc.unit}</span>
                    </div>
                    <Link to={isAuthenticated ? `/member/pesan?serviceId=${svc._id}` : '/daftar'}>
                      <SpringButton className="btn btn-primary btn-sm">Pesan Paket</SpringButton>
                    </Link>
                  </div>
                </div>
              </AnimatedCard>
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
