import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Plus, Search, CheckCircle2, Banknote, Trash2, Scale, ArrowRight, QrCode, Tag, Printer, ClipboardList } from 'lucide-react';
import {
  PageTransition,
  AnimatedCard,
  SegmentedControl,
  SpringButton,
  OrderStatusBadge,
  PaymentStatusBadge,
  BottomSheetModal,
  EmptyState,
} from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime, formatRupiah } from '../../lib/format.js';

const NEXT_STAGE_MAP = {
  menunggu_jemput: { status: 'antrean_cuci', label: 'Terima di Outlet' },
  dijemput_kurir: { status: 'antrean_cuci', label: 'Terima di Outlet', adminOnly: true },
  antrean_cuci: { status: 'sedang_dicuci', label: 'Mulai Cuci' },
  sedang_dicuci: { status: 'setrika_packing', label: 'Setrika & Packing' },
  setrika_packing: { status: 'siap_antar', label: 'Tandai Siap Antar' },
  siap_antar: { status: 'selesai', label: 'Selesaikan Pesanan' },
  diantar_kurir: { status: 'selesai', label: 'Selesaikan Pesanan', adminOnly: true },
};

const KANBAN_COLUMNS = [
  { key: 'jemput', statuses: ['menunggu_jemput', 'dijemput_kurir'], title: 'Jemput & Kurir', accent: '#C86438' },
  { key: 'antrean', statuses: ['antrean_cuci'], title: 'Antrean Cuci', accent: '#0D5CC2' },
  { key: 'dicuci', statuses: ['sedang_dicuci'], title: 'Sedang Dicuci', accent: '#156156' },
  { key: 'setrika', statuses: ['setrika_packing'], title: 'Setrika & Packing', accent: '#7B4FA3' },
  { key: 'antar', statuses: ['siap_antar', 'diantar_kurir'], title: 'Siap / Diantar', accent: '#B4690E' },
  { key: 'selesai', statuses: ['selesai'], title: 'Selesai', accent: '#1E824C' },
];

const VALID_QUEUE_TABS = new Set([
  'all',
  'menunggu_jemput',
  'antrean_cuci',
  'sedang_dicuci',
  'setrika_packing',
  'siap_antar',
  'selesai',
]);

export function OrdersQueuePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const initialView = searchParams.get('view') === 'kanban' ? 'kanban' : 'list';
  const rawInitialStatus = searchParams.get('status') || '';
  const initialTab = VALID_QUEUE_TABS.has(rawInitialStatus) ? rawInitialStatus : 'all';
  const initialQuery = (searchParams.get('q') || '').trim();

  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);
  const [viewMode, setViewMode] = useState(initialView);
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(true);
  const [weightMap, setWeightMap] = useState({});

  const [walkinOpen, setWalkinOpen] = useState(searchParams.get('walkin') === '1');
  const [qrOpen, setQrOpen] = useState(false);
  const [qrInput, setQrInput] = useState('');
  const [labelOrder, setLabelOrder] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [walkinForm, setWalkinForm] = useState({
    customerName: '',
    customerPhone: '',
    serviceId: '',
    qty: 2,
    notes: '',
  });

  useEffect(() => {
    let consumed = false;
    if (searchParams.get('walkin') === '1') {
      setWalkinOpen(true);
      consumed = true;
    }
    const v = searchParams.get('view');
    if (v === 'kanban' || v === 'list') {
      setViewMode(v);
      consumed = true;
    }
    const st = searchParams.get('status');
    if (st) {
      if (VALID_QUEUE_TABS.has(st)) {
        setViewMode('list');
        setTab(st);
      } else {
        setViewMode('kanban');
      }
      consumed = true;
    }
    const qParam = searchParams.get('q');
    if (qParam) {
      const cleanQ = qParam.trim();
      setViewMode('list');
      setTab('all');
      setQuery(cleanQ);
      setDebouncedQuery(cleanQ);
      consumed = true;
    }
    if (consumed) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 280);
    return () => clearTimeout(t);
  }, [query]);

  const loadOrders = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (viewMode === 'list' && tab !== 'all') params.set('status', tab);
      if (debouncedQuery) params.set('q', debouncedQuery);
      const res = await api.get(`/api/orders?${params.toString()}`);
      setOrders(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [viewMode, tab, debouncedQuery, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    api
      .get('/api/services')
      .then((r) => {
        const list = r.data || [];
        setServices(list);
        if (list[0]) setWalkinForm((f) => ({ ...f, serviceId: f.serviceId || list[0]._id }));
      })
      .catch(() => {});
  }, []);

  const advanceOrder = async (order, nextStatus) => {
    try {
      const payload = { status: nextStatus };
      const w = weightMap[order._id];
      if (w) payload.actualWeightKg = Number(w);
      const res = await api.put(`/api/orders/${order._id}/status`, payload);
      showToast(res.pesan);
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const confirmCod = async (order) => {
    try {
      const res = await api.put(`/api/orders/${order._id}/pay/confirm`, {});
      showToast(res.pesan);
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteOrder = async (order) => {
    if (!window.confirm(`Hapus pesanan ${order.ticketCode}?`)) return;
    try {
      await api.del(`/api/orders/${order._id}`);
      showToast('Pesanan berhasil dihapus.');
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const submitWalkin = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/orders', {
        isWalkIn: true,
        customerName: walkinForm.customerName,
        customerPhone: walkinForm.customerPhone,
        items: [{ serviceId: walkinForm.serviceId, qty: Number(walkinForm.qty) }],
        pickupType: 'dropoff',
        deliveryType: 'self_pickup',
        notes: walkinForm.notes,
      });
      showToast(`Pesanan kasir ${res.data.ticketCode} berhasil dicatat.`);
      setWalkinOpen(false);
      setWalkinForm((f) => ({ ...f, customerName: '', customerPhone: '', qty: 2, notes: '' }));
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (!qrOpen) stopCamera();
    return () => stopCamera();
  }, [qrOpen, stopCamera]);

  const applyScannedCode = (raw) => {
    const clean = String(raw || '').replace(/^LAUNDRYKU:/i, '').trim().toUpperCase();
    if (!clean) return;
    setQuery(clean);
    setViewMode('list');
    setTab('all');
    setQrOpen(false);
    setQrInput('');
    showToast(`Menampilkan pesanan ${clean}`);
  };

  const startCameraScan = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);
      if ('BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes[0]?.rawValue) {
              stopCamera();
              applyScannedCode(codes[0].rawValue);
              return;
            }
          } catch {
            // continue scanning
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    } catch {
      showToast('Kamera tidak tersedia. Ketik atau tempel kode tiket secara manual.', 'info');
    }
  };

  const getNextAction = (o) => {
    const rawNext = NEXT_STAGE_MAP[o.status];
    if (!rawNext) return null;
    if (rawNext.adminOnly && !['admin', 'superadmin'].includes(user?.role)) return null;
    if (
      o.status === 'siap_antar' &&
      o.deliveryType === 'deliver_courier' &&
      user?.role === 'staf'
    ) {
      return null;
    }
    return rawNext;
  };

  return (
    <PageTransition>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className={labelOrder ? 'no-print' : undefined} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.8vw, 28px)', fontWeight: 800 }}>Antrean Cucian</h1>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
              Kelola tahapan cucian, catat berat timbang aktual, cetak label kantong, dan konfirmasi tunai.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <SegmentedControl
              layoutId="queue-view-mode"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'list', label: 'Daftar' },
                { value: 'kanban', label: 'Papan Proses' },
              ]}
            />
            <SpringButton className="btn btn-secondary btn-sm" onClick={() => setQrOpen(true)}>
              <QrCode size={15} /> Pindai QR
            </SpringButton>
            <SpringButton className="btn btn-primary btn-sm" onClick={() => setWalkinOpen(true)}>
              <Plus size={15} /> Terima di Outlet
            </SpringButton>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
          {viewMode === 'list' ? (
            <SegmentedControl
              layoutId="panel-order-tabs"
              value={tab}
              onChange={setTab}
              options={[
                { value: 'all', label: 'Semua' },
                { value: 'menunggu_jemput', label: 'Jemput' },
                { value: 'antrean_cuci', label: 'Antrean' },
                { value: 'sedang_dicuci', label: 'Dicuci' },
                { value: 'setrika_packing', label: 'Setrika' },
                { value: 'siap_antar', label: 'Siap Antar' },
                { value: 'selesai', label: 'Selesai' },
              ]}
            />
          ) : (
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-secondary)' }}>
              Geser ke kanan untuk melihat 6 tahap produksi outlet ({orders.length} pesanan)
            </div>
          )}

          <div style={{ position: 'relative', width: 'min(100%, 260px)' }}>
            <Search size={15} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
            <input
              id="queue-search"
              name="queueSearch"
              className="field-input"
              style={{ paddingLeft: 36, paddingTop: 9, paddingBottom: 9, borderRadius: 999, background: '#fff' }}
              placeholder="Cari resi / nama / HP..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="surface-card-sm" style={{ padding: 24 }}>Memuat antrean pesanan...</div>
        ) : viewMode === 'kanban' ? (
          <div className="kanban-board">
            {KANBAN_COLUMNS.map((col) => {
              const colOrders = orders.filter((o) => col.statuses.includes(o.status));
              return (
                <div key={col.key} className="kanban-col">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8, borderBottom: `2px solid ${col.accent}` }}>
                    <strong style={{ fontSize: 13.5, color: 'var(--ink-primary)' }}>{col.title}</strong>
                    <span
                      className="tabular"
                      style={{
                        padding: '2px 9px',
                        borderRadius: 99,
                        background: `${col.accent}18`,
                        color: col.accent,
                        fontSize: 12,
                        fontWeight: 800,
                      }}
                    >
                      {colOrders.length}
                    </span>
                  </div>

                  {colOrders.length === 0 ? (
                    <div style={{ padding: '18px 10px', textAlign: 'center', fontSize: 12.5, color: 'var(--ink-muted)' }}>
                      Tidak ada pesanan di tahap ini
                    </div>
                  ) : (
                    colOrders.map((o) => {
                      const nextAction = getNextAction(o);
                      return (
                        <AnimatedCard
                          key={o._id}
                          className="surface-card-sm card-glow"
                          style={{ padding: 13, display: 'flex', flexDirection: 'column', gap: 8 }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>{o.ticketCode}</span>
                            <PaymentStatusBadge status={o.paymentStatus} />
                          </div>
                          <div style={{ fontWeight: 800, fontSize: 14 }}>{o.customerName}</div>
                          <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', lineHeight: 1.4 }}>
                            {o.items.map((i) => `${i.serviceName} × ${i.qty} ${i.unit}`).join(', ')}
                          </div>
                          <div className="tabular" style={{ fontWeight: 800, fontSize: 14.5, color: 'var(--brand-primary)' }}>
                            {formatRupiah(o.grandTotal || o.totalAmount)}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 2 }}>
                            {nextAction && (
                              <SpringButton
                                className="btn btn-primary btn-sm btn-block"
                                disabled={nextAction.status === 'selesai' && o.paymentStatus !== 'lunas'}
                                title={nextAction.status === 'selesai' && o.paymentStatus !== 'lunas' ? 'Konfirmasi pembayaran COD dulu' : undefined}
                                onClick={() => advanceOrder(o, nextAction.status)}
                              >
                                {nextAction.label} <ArrowRight size={13} />
                              </SpringButton>
                            )}
                            {o.paymentStatus !== 'lunas' && o.status !== 'dibatalkan' && (
                              <SpringButton className="btn btn-terracotta btn-sm btn-block" onClick={() => confirmCod(o)}>
                                <Banknote size={13} /> Konfirmasi COD
                              </SpringButton>
                            )}
                          </div>
                        </AnimatedCard>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Tidak ada pesanan di antrean ini"
            description="Coba ubah tab filter status atau kata kunci pencarian resi."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {orders.map((o) => {
              const nextAction = getNextAction(o);
              return (
                <AnimatedCard key={o._id} className="surface-card-sm card-glow" style={{ padding: 18 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14 }}>
                    <div style={{ minWidth: 0, flex: '1 1 250px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--ink-muted)' }}>{o.ticketCode}</span>
                        <OrderStatusBadge status={o.status} />
                        <PaymentStatusBadge status={o.paymentStatus} />
                        {o.isWalkIn && <span className="badge badge-neutral">Kasir Outlet</span>}
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 800, marginTop: 6 }}>
                        {o.customerName} <span style={{ fontWeight: 500, fontSize: 13, color: 'var(--ink-muted)' }}>· {o.customerPhone}</span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 3 }}>
                        {o.items.map((i) => `${i.serviceName} × ${i.qty} ${i.unit}`).join(' · ')}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 4 }}>
                        {formatDateTime(o.createdAt)} {o.actualWeightKg ? `· Berat aktual: ${o.actualWeightKg} kg` : ''}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10, marginLeft: 'auto' }}>
                      <div className="tabular font-display" style={{ fontSize: 19, fontWeight: 800, color: 'var(--ink-primary)' }}>
                        {formatRupiah(o.grandTotal || o.totalAmount)}
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end', alignItems: 'center' }}>
                        {o.status === 'antrean_cuci' && (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <Scale size={14} color="var(--ink-muted)" />
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              placeholder="Berat kg"
                              value={weightMap[o._id] || ''}
                              onChange={(e) => setWeightMap({ ...weightMap, [o._id]: e.target.value })}
                              style={{
                                width: 88,
                                padding: '6px 9px',
                                borderRadius: 10,
                                border: '1px solid var(--border-strong)',
                                fontSize: 12.5,
                              }}
                            />
                          </div>
                        )}

                        {o.paymentStatus !== 'lunas' && o.status !== 'dibatalkan' && (
                          <SpringButton className="btn btn-terracotta btn-sm" onClick={() => confirmCod(o)}>
                            <Banknote size={14} /> Konfirmasi COD
                          </SpringButton>
                        )}

                        {nextAction && (
                          <SpringButton
                            className="btn btn-primary btn-sm"
                            disabled={nextAction.status === 'selesai' && o.paymentStatus !== 'lunas'}
                            title={nextAction.status === 'selesai' && o.paymentStatus !== 'lunas' ? 'Konfirmasi pembayaran COD dulu' : undefined}
                            onClick={() => advanceOrder(o, nextAction.status)}
                          >
                            <CheckCircle2 size={14} /> {nextAction.label}
                          </SpringButton>
                        )}

                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '7px 10px' }}
                          onClick={() => setLabelOrder(o)}
                          title="Cetak Label Kantong"
                        >
                          <Tag size={14} /> Label
                        </button>

                        {(user?.role === 'admin' || user?.role === 'superadmin') && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            style={{ padding: '7px 9px' }}
                            onClick={() => deleteOrder(o)}
                            aria-label={`Hapus ${o.ticketCode}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </AnimatedCard>
              );
            })}
          </div>
        )}
        </div>

        {/* Walk-in POS Modal */}
        <BottomSheetModal
          open={walkinOpen}
          onClose={() => setWalkinOpen(false)}
          title="Terima Cucian Langsung di Outlet"
          subtitle="Untuk pelanggan yang datang langsung ke konter."
        >
          <form onSubmit={submitWalkin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Nama Pelanggan Tamu</label>
              <input className="field-input" required value={walkinForm.customerName} onChange={(e) => setWalkinForm({ ...walkinForm, customerName: e.target.value })} placeholder="Bapak Hendra Wijaya" />
            </div>
            <div className="field-group">
              <label className="field-label">Nomor WhatsApp / HP</label>
              <input className="field-input" required value={walkinForm.customerPhone} onChange={(e) => setWalkinForm({ ...walkinForm, customerPhone: e.target.value })} placeholder="0813xxxxxxxx" />
            </div>
            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">Pilih Layanan</label>
                <select className="field-select" value={walkinForm.serviceId} onChange={(e) => setWalkinForm({ ...walkinForm, serviceId: e.target.value })}>
                  {services.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({formatRupiah(s.price)}/{s.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label">Jumlah (kg / pcs)</label>
                <input type="number" step="0.5" min="0.5" required className="field-input" value={walkinForm.qty} onChange={(e) => setWalkinForm({ ...walkinForm, qty: e.target.value })} />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Catatan Outlet (Opsional)</label>
              <input className="field-input" value={walkinForm.notes} onChange={(e) => setWalkinForm({ ...walkinForm, notes: e.target.value })} />
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" style={{ marginTop: 6 }}>
              Simpan Pesanan Kasir
            </SpringButton>
          </form>
        </BottomSheetModal>

        {/* QR Ticket Scanner Modal */}
        <BottomSheetModal open={qrOpen} onClose={() => setQrOpen(false)} title="Pindai QR Tiket Cucian" subtitle="Arahkan kamera ke QR struk atau ketik nomor resi untuk membuka pesanan.">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {cameraActive ? (
              <div style={{ borderRadius: 16, overflow: 'hidden', background: '#111', aspectRatio: '4 / 3' }}>
                <video ref={videoRef} playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            ) : (
              <SpringButton className="btn btn-soft btn-block" onClick={startCameraScan}>
                <QrCode size={16} /> Aktifkan Kamera Pemindai QR
              </SpringButton>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                applyScannedCode(qrInput);
              }}
              style={{ display: 'flex', gap: 8 }}
            >
              <input
                className="field-input"
                placeholder="Tempel hasil QR atau kode LDR-..."
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                required
              />
              <SpringButton type="submit" className="btn btn-primary btn-sm">Cari</SpringButton>
            </form>
          </div>
        </BottomSheetModal>

        {/* Printable Laundry Bag Label Modal */}
        <BottomSheetModal open={Boolean(labelOrder)} onClose={() => setLabelOrder(null)} title="Label Kantong Cucian">
          {labelOrder && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="receipt-printable" style={{ padding: 18, borderRadius: 16, border: '2px dashed var(--ink-primary)', background: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--brand-primary)', textTransform: 'uppercase' }}>
                    LABEL KANTONG · {labelOrder.outletName || 'LaundryKu Kesambi'}
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 800, marginTop: 2 }}>{labelOrder.ticketCode}</div>
                  <div style={{ fontSize: 14.5, fontWeight: 700, marginTop: 4 }}>{labelOrder.customerName}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>{labelOrder.customerPhone}</div>
                  <div style={{ fontSize: 12.5, marginTop: 6 }}>
                    {labelOrder.items.map((i) => `${i.serviceName} (${i.qty} ${i.unit})`).join(', ')}
                  </div>
                  {labelOrder.actualWeightKg && <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>Berat Aktual: {labelOrder.actualWeightKg} kg</div>}
                  {labelOrder.notes && <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>Catatan: {labelOrder.notes}</div>}
                </div>
                <QRCodeSVG value={`LAUNDRYKU:${labelOrder.ticketCode}`} size={92} />
              </div>
              <SpringButton className="btn btn-primary btn-block no-print" onClick={() => window.print()}>
                <Printer size={15} /> Cetak Label Kantong
              </SpringButton>
            </div>
          )}
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}
