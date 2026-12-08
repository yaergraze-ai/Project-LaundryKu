import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send, MessageCircle, CheckCheck } from 'lucide-react';
import { PageTransition, SpringButton } from '../../components/MotionPrimitives.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime } from '../../lib/format.js';

const MEMBER_QUICK_REPLIES = [
  'Kapan kurir menjemput?',
  'Status cucian saya bagaimana?',
  'Minta pewangi Sakura ya',
  'Bisa diproses Express 6 jam?',
];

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

  const sendText = async (text) => {
    const clean = String(text || '').trim();
    if (!clean || sending) return;
    setSending(true);
    try {
      const res = await api.post('/api/chat/messages', { threadKey, orderId, body: clean });
      setMessages((prev) => [...prev, res.data]);
      setBody('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const sendMessage = (e) => {
    e.preventDefault();
    sendText(body);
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
                  <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 4, fontSize: 10.5, opacity: 0.78, marginTop: 4 }}>
                    <span>{formatDateTime(m.createdAt)}</span>
                    {mine && <CheckCheck size={13} />}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <div style={{ padding: '8px 14px 2px', borderTop: '1px solid var(--border-hairline)', background: 'var(--bg-surface)', display: 'flex', gap: 6, overflowX: 'auto' }}>
          {MEMBER_QUICK_REPLIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendText(q)}
              disabled={sending}
              style={{
                border: '1px solid var(--border-hairline)',
                background: 'var(--bg-subtle)',
                color: 'var(--brand-primary)',
                borderRadius: 99,
                padding: '5px 11px',
                fontSize: 11.5,
                fontWeight: 700,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
            >
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={sendMessage} style={{ padding: '10px 14px 14px', display: 'flex', gap: 10, background: 'var(--bg-surface)', alignItems: 'center' }}>
          <input
            className="field-input"
            style={{ borderRadius: 99, padding: '10px 16px' }}
            placeholder="Tulis pesan untuk outlet..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <SpringButton type="submit" className="btn btn-primary" style={{ borderRadius: 99 }} disabled={sending || !body.trim()}>
            <Send size={16} /> Kirim
          </SpringButton>
        </form>
      </div>
    </PageTransition>
  );
}
