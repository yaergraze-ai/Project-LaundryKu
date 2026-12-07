import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Sparkles } from 'lucide-react';
import { PageTransition, SegmentedControl, SpringButton, EmptyState } from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { CATEGORY_LABELS, formatRupiah } from '../../lib/format.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function ServicesPage() {
  const { isAuthenticated } = useAuth();
  const [services, setServices] = useState([]);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (query.trim()) params.set('q', query.trim());
    api
      .get(`/api/services?${params.toString()}`)
      .then((res) => setServices(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [category, query]);

  const catOptions = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label }));

  return (
    <PageTransition>
      <div className="container" style={{ paddingTop: 24, paddingBottom: 40 }}>
        <div style={{ marginBottom: 20 }}>
          <span className="badge badge-teal" style={{ marginBottom: 8 }}>Katalog Resmi · Sinkron Android</span>
          <h1 style={{ margin: 0, fontSize: 'clamp(26px, 3.6vw, 38px)', fontWeight: 800 }}>
            Layanan & Tarif
          </h1>
          <p style={{ margin: '6px 0 0', color: 'var(--ink-secondary)', fontSize: 14.5 }}>
            Ongkir flat Rp5.000 per perjalanan, otomatis GRATIS untuk pesanan mulai Rp50.000.
          </p>
        </div>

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
              <div key={i} className="surface-card-sm" style={{ height: 290, opacity: 0.5 }} />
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
            {services.map((svc) => (
              <div key={svc._id} className="service-photo-card">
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
              </div>
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
