import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Clock, Sparkles } from 'lucide-react';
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
      <div className="container" style={{ paddingTop: 36, paddingBottom: 40 }}>
        <div style={{ marginBottom: 24 }}>
          <span className="badge badge-teal" style={{ marginBottom: 8 }}>Katalog Resmi LaundryKu</span>
          <h1 className="font-display" style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 600 }}>
            Daftar Layanan & Tarif Transparan
          </h1>
          <p style={{ margin: '8px 0 0', color: 'var(--ink-secondary)', fontSize: 15 }}>
            Ongkir flat Rp 5.000 per perjalanan, otomatis GRATIS untuk pesanan mulai Rp 50.000.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <SegmentedControl options={catOptions} value={category} onChange={setCategory} layoutId="public-svc-cat" />
          <div style={{ position: 'relative', width: 'min(100%, 280px)' }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
            <input
              type="search"
              className="field-input"
              style={{ paddingLeft: 38 }}
              placeholder="Cari layanan..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="grid-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="surface-card-sm" style={{ height: 280, opacity: 0.5 }} />
            ))}
          </div>
        ) : services.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="Layanan tidak ditemukan"
            description="Coba ubah kategori atau kata kunci pencarian Anda."
          />
        ) : (
          <div className="grid-3">
            {services.map((svc) => (
              <div key={svc._id} className="surface-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div style={{ height: 155, overflow: 'hidden', background: '#EAE7E0', position: 'relative' }}>
                  <img
                    src={`/images/${svc.imageKey || 'service-express-shirt.jpg'}`}
                    alt={svc.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <span className="badge badge-neutral" style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(255,255,255,0.9)' }}>
                    <Clock size={12} /> {svc.etaHours} jam
                  </span>
                </div>
                <div style={{ padding: 18, flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand-primary)', textTransform: 'uppercase' }}>
                    {CATEGORY_LABELS[svc.category] || svc.category} · {svc.code}
                  </div>
                  <div style={{ fontSize: 17, fontWeight: 700 }}>{svc.name}</div>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-muted)', flex: 1 }}>{svc.description}</p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--border-hairline)' }}>
                    <div>
                      <span className="tabular" style={{ fontSize: 18, fontWeight: 800, color: 'var(--brand-primary)' }}>
                        {formatRupiah(svc.price)}
                      </span>
                      <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}> / {svc.unit}</span>
                    </div>
                    <Link to={isAuthenticated ? `/member/pesan?serviceId=${svc._id}` : '/daftar'}>
                      <SpringButton className="btn btn-primary btn-sm">Pesan</SpringButton>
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
