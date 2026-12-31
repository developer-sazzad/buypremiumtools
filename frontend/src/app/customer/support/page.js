'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { LifeBuoy, MessageSquare, Send, Plus } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatDate } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';

export default function CustomerSupportPage() {
  const { user, notify } = useApp();
  const [tab, setTab] = useState('tickets'); // 'tickets' | 'live_chat'

  // Support Tickets
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');
  const [form, setForm] = useState({ subject: '', category: 'order', priority: 'medium', message: '' });

  // Live Chat threads synced with logged-in customer
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [chatText, setChatText] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const chatEndRef = useRef(null);

  const loadTickets = useCallback(() => {
    apiFetch('/support', { skipCache: true })
      .then((r) => setTickets(r.data || []))
      .catch(() => {});
  }, []);

  const loadChats = useCallback(() => {
    apiFetch('/chat/my/sessions', { skipCache: true })
      .then((r) => {
        const list = r.data || [];
        setChats(list);
        if (!activeChatId && list.length > 0) setActiveChatId(list[0].session_id);
      })
      .catch(() => {});
  }, [activeChatId]);

  useEffect(() => {
    loadTickets();
    loadChats();
    const timer = setInterval(() => {
      loadChats();
      if (selected?.id) {
        apiFetch(`/support/${selected.id}`, { skipCache: true })
          .then((r) => { if (r.data) setSelected(r.data); })
          .catch(() => {});
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [loadTickets, loadChats, selected?.id]);

  const activeChat = chats.find((c) => c.session_id === activeChatId) || null;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages?.length]);

  const openTicket = async (id) => {
    const res = await apiFetch(`/support/${id}`, { skipCache: true });
    setSelected(res.data);
  };

  const createTicket = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/support', { method: 'POST', body: JSON.stringify(form) });
      setForm({ subject: '', category: 'order', priority: 'medium', message: '' });
      notify('Support ticket opened! Our admin team has been notified.');
      loadTickets();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !selected) return;
    await apiFetch(`/support/${selected.id}/reply`, { method: 'POST', body: JSON.stringify({ message: reply }) });
    setReply('');
    openTicket(selected.id);
    notify('Reply sent!');
  };

  const startNewLiveChat = () => {
    const newId = `cust_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const placeholder = {
      session_id: newId,
      visitor_name: user?.full_name || 'Customer',
      visitor_email: user?.email || '',
      last_message: 'Start typing below...',
      last_at: new Date().toISOString(),
      messages: [],
    };
    setChats((prev) => [placeholder, ...prev]);
    setActiveChatId(newId);
    setTab('live_chat');
  };

  const sendLiveChatMsg = async (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    const sessionId = activeChatId || `cust_${Date.now()}`;
    setSendingChat(true);
    try {
      await apiFetch('/chat/send', {
        method: 'POST',
        body: JSON.stringify({
          session_id: sessionId,
          name: user?.full_name || 'Customer',
          email: user?.email || '',
          whatsapp: user?.phone || '',
          text: chatText.trim(),
        }),
      });
      setChatText('');
      setActiveChatId(sessionId);
      await loadChats();
    } catch (err) {
      notify(err.message || 'Failed to send message', 'error');
    } finally {
      setSendingChat(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white">Support &amp; Live Chat</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Open support tickets or view live replies from our admin team.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-white dark:bg-[#111116] p-1 border border-zinc-200 dark:border-white/10">
          <button
            type="button"
            onClick={() => setTab('tickets')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
              tab === 'tickets'
                ? 'bg-orange-500 text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <LifeBuoy className="h-4 w-4" /> Support Tickets ({tickets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('live_chat')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
              tab === 'live_chat'
                ? 'bg-orange-500 text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <MessageSquare className="h-4 w-4" /> Live Chat ({chats.length})
          </button>
        </div>
      </div>

      {tab === 'tickets' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <form onSubmit={createTicket} className="rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-5 space-y-3 shadow-sm">
              <h2 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <LifeBuoy className="h-4 w-4 text-orange-500" /> Open Support Ticket
              </h2>
              <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Subject" className="input-field text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field text-sm">
                  <option value="order">Order Issue</option>
                  <option value="subscription">Subscription</option>
                  <option value="download">Download / Key</option>
                  <option value="billing">Billing</option>
                </select>
                <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="input-field text-sm">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <textarea required rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Describe your issue..." className="input-field text-sm" />
              <button type="submit" className="btn-primary w-full text-sm">Submit Ticket</button>
            </form>

            <div className="rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-4 space-y-2 shadow-sm">
              <h3 className="text-xs font-bold text-zinc-500 uppercase">Your Tickets</h3>
              {tickets.length === 0 ? (
                <p className="text-sm text-zinc-400 py-3">No tickets yet.</p>
              ) : (
                tickets.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => openTicket(t.id)}
                    className={`w-full text-left rounded-xl p-3 border text-sm transition ${
                      selected?.id === t.id
                        ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-500/15'
                        : 'border-zinc-100 dark:border-white/10 hover:bg-zinc-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-bold text-zinc-900 dark:text-white truncate">{t.subject}</span>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">{t.ticket_number} • {formatDate(t.created_at)}</p>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-5 flex flex-col min-h-[440px] shadow-sm">
            {!selected ? (
              <div className="flex-1 flex items-center justify-center text-sm text-zinc-400">
                Select a ticket to view conversation
              </div>
            ) : (
              <>
                <div className="pb-3 border-b border-zinc-100 dark:border-white/10 flex justify-between items-center">
                  <div>
                    <h2 className="text-base font-bold text-zinc-900 dark:text-white">{selected.subject}</h2>
                    <p className="text-xs text-zinc-400">{selected.ticket_number}</p>
                  </div>
                  <StatusBadge status={selected.status} />
                </div>
                <div className="flex-1 overflow-y-auto py-4 space-y-3">
                  {(selected.support_messages || []).map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-2xl p-3.5 text-sm max-w-[85%] ${
                        m.is_admin_reply
                          ? 'bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-500/30 text-zinc-900 dark:text-white'
                          : 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 ml-auto'
                      }`}
                    >
                      <p className="font-bold text-xs opacity-75 mb-1">
                        {m.is_admin_reply ? 'Support Admin' : 'You'}
                      </p>
                      <p className="whitespace-pre-wrap">{m.message}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendReply} className="pt-3 border-t border-zinc-100 dark:border-white/10 flex gap-2">
                  <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type your reply..." className="input-field text-sm" />
                  <button type="submit" className="btn-primary text-sm"><Send className="h-4 w-4" /></button>
                </form>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase text-zinc-500">Your Live Chats</h3>
              <button
                type="button"
                onClick={startNewLiveChat}
                className="inline-flex items-center gap-1 rounded-lg bg-orange-500 hover:bg-orange-600 text-white px-2.5 py-1 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> New Chat
              </button>
            </div>
            {chats.length === 0 ? (
              <p className="text-sm text-zinc-400 py-6 text-center">
                No live chats yet. Click &ldquo;New Chat&rdquo; to message our admin team directly.
              </p>
            ) : (
              chats.map((c) => (
                <button
                  key={c.session_id}
                  onClick={() => setActiveChatId(c.session_id)}
                  className={`w-full text-left rounded-xl p-3 border transition ${
                    activeChatId === c.session_id
                      ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-500/15'
                      : 'border-zinc-100 dark:border-white/10 hover:bg-zinc-50 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-zinc-900 dark:text-white truncate">
                      Chat #{c.session_id.slice(-6)}
                    </span>
                    {c.has_admin_reply && (
                      <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[11px] font-bold">
                        Replied
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-1">{c.last_message}</p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-5 flex flex-col min-h-[440px] max-h-[540px] shadow-sm">
            {!activeChat ? (
              <div className="flex-1 flex flex-col items-center justify-center text-sm text-zinc-400 gap-3">
                <MessageSquare className="h-8 w-8 opacity-40" />
                <p>Select a chat or start a new conversation with our live admin.</p>
                <button type="button" onClick={startNewLiveChat} className="btn-primary text-sm">
                  Start Live Chat
                </button>
              </div>
            ) : (
              <>
                <div className="pb-3 border-b border-zinc-100 dark:border-white/10 flex justify-between items-center">
                  <div>
                    <h2 className="font-bold text-zinc-900 dark:text-white">Live Support Chat</h2>
                    <p className="text-xs text-zinc-400">Replies from admin appear here automatically</p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-600">
                    {activeChat.typing?.admin ? '● Admin is typing...' : '● Connected'}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto py-4 space-y-3">
                  {(activeChat.messages || []).map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-2xl p-3.5 text-sm max-w-[85%] ${
                        m.sender === 'admin'
                          ? 'bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-500/30 text-zinc-900 dark:text-white'
                          : 'bg-orange-500 text-white ml-auto'
                      }`}
                    >
                      <p className="font-bold text-xs opacity-75 mb-1">
                        {m.sender === 'admin' ? m.sender_name || 'Support Admin' : 'You'}
                      </p>
                      <p className="whitespace-pre-wrap">{m.text}</p>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                <form onSubmit={sendLiveChatMsg} className="pt-3 border-t border-zinc-100 dark:border-white/10 flex gap-2">
                  <input
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder="Write a message to admin..."
                    className="input-field text-sm"
                  />
                  <button disabled={sendingChat} type="submit" className="btn-primary text-sm">
                    <Send className="h-4 w-4" /> Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
