import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send, MessageCircle } from 'lucide-react';
import { PageTransition, SpringButton } from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime } from '../../lib/format.js';

export function MemberChatPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId') || undefined;
  const threadKey = orderId ? `order:${orderId}` : `member:${user?._id}`;

  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const loadMessages = async () => {
    if (!user?._id) return;
    try {
      const res = await api.get(`/api/chat/messages?threadKey=${encodeURIComponent(threadKey)}`);
      setMessages(res.data || []);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadMessages();
    const timer = setInterval(() => {
      if (!document.hidden) loadMessages();
    }, 6000);
    return () => clearInterval(timer);
  }, [threadKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    try {
      const res = await api.post('/api/chat/messages', { threadKey, orderId, body: body.trim() });
      setMessages((prev) => [...prev, res.data]);
      setBody('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <PageTransition>
      <div className="surface-card" style={{ maxWidth: 760, margin: '0 auto', overflow: 'hidden', display: 'flex', flexDirection: 'column', height: 'min(74vh, 620px)' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-hairline)', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 14, background: 'var(--brand-tint)', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MessageCircle size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15.5 }}>Chat Outlet LaundryKu Cirebon</div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              {orderId ? 'Percakapan terkait pesanan aktif Anda' : 'Tanyakan jadwal jemput, noda pakaian, atau bantuan pembayaran'}
            </div>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--bg-subtle)' }}>
          {messages.length === 0 ? (
            <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--ink-muted)', fontSize: 14 }}>
              Belum ada pesan. Mulai percakapan dengan staf outlet kami!
            </div>
          ) : (
            messages.map((m) => {
              const mine = m.senderRole === 'member';
              return (
                <div
                  key={m._id}
                  style={{
                    alignSelf: mine ? 'flex-end' : 'flex-start',
                    maxWidth: '80%',
                    padding: '10px 14px',
                    borderRadius: mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                    background: mine ? 'var(--brand-primary)' : 'var(--bg-surface)',
                    color: mine ? '#fff' : 'var(--ink-primary)',
                    border: mine ? 'none' : '1px solid var(--border-hairline)',
                    boxShadow: 'var(--shadow-xs)',
                  }}
                >
                  {!mine && (
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand-primary)', marginBottom: 3 }}>
                      {m.senderName} ({m.senderRole})
                    </div>
                  )}
                  <div style={{ fontSize: 14, lineHeight: 1.5 }}>{m.body}</div>
                  <div style={{ fontSize: 10.5, opacity: 0.72, marginTop: 4, textAlign: 'right' }}>
                    {formatDateTime(m.createdAt)}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={sendMessage} style={{ padding: 14, borderTop: '1px solid var(--border-hairline)', display: 'flex', gap: 10, background: 'var(--bg-surface)' }}>
          <input
            className="field-input"
            placeholder="Tulis pesan untuk outlet..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <SpringButton type="submit" className="btn btn-primary" disabled={sending}>
            <Send size={16} /> Kirim
          </SpringButton>
        </form>
      </div>
    </PageTransition>
  );
}
