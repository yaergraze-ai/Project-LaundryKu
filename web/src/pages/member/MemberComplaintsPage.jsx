import React, { useEffect, useState, useCallback } from 'react';
import { ShieldAlert, Plus, CheckCircle2, Clock, Send } from 'lucide-react';
import {
  PageTransition,
  AnimatedCard,
  SpringButton,
  BottomSheetModal,
  EmptyState,
} from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime } from '../../lib/format.js';

const STATUS_META = {
  terbuka: { label: 'Menunggu Outlet', badge: 'badge-terracotta' },
  diproses: { label: 'Sedang Ditangani', badge: 'badge-warning' },
  selesai: { label: 'Selesai', badge: 'badge-success' },
};

export function MemberComplaintsPage() {
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ orderId: '', subject: '', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});

  const sendReply = async (complaintId) => {
    const body = String(replyDrafts[complaintId] || '').trim();
    if (!body) return;
    try {
      await api.post(`/api/complaints/${complaintId}/reply`, { body });
      setReplyDrafts((prev) => ({ ...prev, [complaintId]: '' }));
      showToast('Balasan terkirim.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const load = useCallback(async () => {
    try {
      const [cRes, oRes] = await Promise.all([
        api.get('/api/complaints'),
        api.get('/api/orders'),
      ]);
      setComplaints(cRes.data || []);
      setOrders(oRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const selected = orders.find((o) => o._id === form.orderId);
      const res = await api.post('/api/complaints', {
        orderId: form.orderId || undefined,
        ticketCode: selected?.ticketCode || '',
        subject: form.subject,
        description: form.description,
      });
      showToast(res.pesan || 'Tiket komplain berhasil dikirim.');
      setOpen(false);
      setForm({ orderId: '', subject: '', description: '' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 30px)', fontWeight: 800 }}>Komplain & Garansi</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              Jaminan garansi cuci ulang gratis jika pakaian kurang bersih atau kurang rapi.
            </p>
          </div>
          <SpringButton className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
            <Plus size={15} /> Ajukan Komplain
          </SpringButton>
        </div>

        {loading ? (
          <div className="surface-card-sm" style={{ padding: 24 }}>Memuat tiket komplain...</div>
        ) : complaints.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="Belum ada komplain atau klaim garansi"
            description="Jika ada kendala pada hasil cucian atau pengantaran, ajukan tiket agar outlet segera menindaklanjuti."
            action={
              <SpringButton className="btn btn-primary" onClick={() => setOpen(true)}>
                <Plus size={15} /> Buat Tiket Pertama
              </SpringButton>
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {complaints.map((c, idx) => {
              const st = STATUS_META[c.status] || STATUS_META.terbuka;
              return (
                <AnimatedCard
                  key={c._id}
                  delay={idx * 0.04}
                  className="surface-card-sm card-glow"
                  style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span className={`badge ${st.badge}`}>{st.label}</span>
                      {c.ticketCode && <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>{c.ticketCode}</span>}
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={12} /> {formatDateTime(c.createdAt)}
                    </span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 15.5 }}>{c.subject}</div>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.55 }}>{c.description}</p>
                  {c.resolution && (
                    <div style={{ padding: '11px 14px', borderRadius: 14, background: 'var(--brand-tint)', fontSize: 13, color: 'var(--ink-primary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, color: 'var(--brand-primary)', fontSize: 12, marginBottom: 3 }}>
                        <CheckCircle2 size={14} /> Tindak Lanjut Outlet {c.resolvedBy ? `(${c.resolvedBy})` : ''}
                      </div>
                      {c.resolution}
                    </div>
                  )}
                  {(c.replies || []).length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 6, borderTop: '1px solid var(--border-hairline)' }}>
                      {c.replies.map((r, rIdx) => (
                        <div key={r._id || rIdx} style={{ padding: '8px 12px', borderRadius: 12, background: r.senderRole === 'member' ? 'var(--bg-subtle)' : 'var(--brand-tint)', fontSize: 13 }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: r.senderRole === 'member' ? 'var(--ink-secondary)' : 'var(--brand-primary)' }}>
                            {r.senderName} · {formatDateTime(r.at)}
                          </div>
                          <div>{r.body}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {c.status !== 'selesai' && (
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <input
                        className="field-input"
                        style={{ padding: '8px 12px', fontSize: 13 }}
                        placeholder="Tulis balasan ke outlet..."
                        value={replyDrafts[c._id] || ''}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [c._id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            sendReply(c._id);
                          }
                        }}
                      />
                      <SpringButton className="btn btn-soft btn-sm" onClick={() => sendReply(c._id)}>
                        <Send size={14} /> Kirim
                      </SpringButton>
                    </div>
                  )}
                </AnimatedCard>
              );
            })}
          </div>
        )}

        <BottomSheetModal
          open={open}
          onClose={() => setOpen(false)}
          title="Buat Tiket Komplain & Garansi"
          subtitle="Pilih pesanan terkait (opsional) lalu jelaskan kendala yang dialami."
        >
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Pesanan Terkait (Opsional)</label>
              <select className="field-select" value={form.orderId} onChange={(e) => setForm({ ...form, orderId: e.target.value })}>
                <option value="">-- Keluhan Umum / Tanpa Nomor Resi --</option>
                {orders.map((o) => (
                  <option key={o._id} value={o._id}>
                    {o.ticketCode} · {o.items.map((i) => i.serviceName).join(', ')}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Judul Kendala</label>
              <input
                className="field-input"
                required
                placeholder="Misal: Noda kerah belum hilang / kancing lepas"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Penjelasan Detail</label>
              <textarea
                className="field-textarea"
                rows={3}
                required
                placeholder="Jelaskan detail pakaian dan ekspektasi garansi cuci ulang..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <SpringButton type="submit" className="btn btn-primary btn-block" disabled={submitting} style={{ marginTop: 4 }}>
              {submitting ? 'Mengirim...' : 'Kirim Tiket Garansi'}
            </SpringButton>
          </form>
        </BottomSheetModal>
      </div>
    </PageTransition>
  );
}
