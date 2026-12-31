'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MessageSquare, LifeBuoy, Send, RefreshCw, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatDate } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';

export default function AdminLiveChatAndSupportPage() {
  const searchParams = useSearchParams();
  const { notify } = useApp();

  const [activeTab, setActiveTab] = useState(
    searchParams?.get('tab') === 'tickets' ? 'tickets' : 'live_chat'
  );

  // Live Chat state
  const [sessions, setSessions] = useState([]);
  const [chatSearch, setChatSearch] = useState('');
  const [chatFilter, setChatFilter] = useState('all');
  const [activeId, setActiveId] = useState(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);
  const lastTypingPingRef = useRef(0);

  // Support Tickets state
  const [tickets, setTickets] = useState([]);
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketReply, setTicketReply] = useState('');
  const [sendingTicketReply, setSendingTicketReply] = useState(false);

  useEffect(() => {
    if (searchParams?.get('tab') === 'tickets') setActiveTab('tickets');
  }, [searchParams]);

  const loadSessions = useCallback(async () => {
    try {
      const res = await apiFetch('/admin/chats', { skipCache: true });
      const list = res.data || [];
      setSessions(list);
      if (!activeId && list.length > 0) setActiveId(list[0].session_id);
    } catch {
      // ignore
    }
  }, [activeId]);

  const loadTickets = useCallback(async () => {
    try {
      const res = await apiFetch('/support', { skipCache: true });
      setTickets(res.data || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadSessions();
    loadTickets();
    const timer = setInterval(() => {
      loadSessions();
      loadTickets();
    }, 3000);
    return () => clearInterval(timer);
  }, [loadSessions, loadTickets]);

  const activeSession = sessions.find((s) => s.session_id === activeId) || null;
  const visitorTyping = Boolean(activeSession?.typing?.visitor);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages?.length, visitorTyping]);

  const handleReplyChange = (val) => {
    setReply(val);
    if (!activeSession) return;
    const now = Date.now();
    if (val.trim() && now - lastTypingPingRef.current > 1800) {
      lastTypingPingRef.current = now;
      apiFetch(`/chat/${activeSession.session_id}/typing`, {
        method: 'POST',
        body: JSON.stringify({ sender: 'admin', isTyping: true }),
      }).catch(() => { });
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !activeSession) return;
    setSending(true);
    try {
      await apiFetch(`/admin/chats/${activeSession.session_id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ text: reply.trim() }),
      });
      setReply('');
      await loadSessions();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const openTicket = async (id) => {
    try {
      const res = await apiFetch(`/support/${id}`, { skipCache: true });
      setSelectedTicket(res.data);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleSendTicketReply = async (e) => {
    e.preventDefault();
    if (!ticketReply.trim() || !selectedTicket) return;
    setSendingTicketReply(true);
    try {
      await apiFetch(`/support/${selectedTicket.id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ message: ticketReply.trim() }),
      });
      setTicketReply('');
      await openTicket(selectedTicket.id);
      await loadTickets();
      notify('Ticket reply sent to customer');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSendingTicketReply(false);
    }
  };

  const updateTicketStatus = async (status) => {
    if (!selectedTicket) return;
    await apiFetch(`/support/${selectedTicket.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    notify(`Ticket marked ${status}`);
    await openTicket(selectedTicket.id);
    await loadTickets();
  };

  const unreadChatsCount = sessions.reduce((acc, s) => acc + (s.unread || 0), 0);
  const openTicketsCount = tickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length;

  const filteredSessions = sessions.filter((s) => {
    if (chatFilter === 'unread' && !(s.unread > 0)) return false;
    const q = chatSearch.trim().toLowerCase();
    if (!q) return true;
    return [s.visitor_name, s.visitor_email, s.visitor_whatsapp, s.last_message]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const filteredTickets = tickets.filter((t) => {
    if (ticketStatusFilter && t.status !== ticketStatusFilter) return false;
    const q = ticketSearch.trim().toLowerCase();
    if (!q) return true;
    return [t.ticket_number, t.subject, t.user?.full_name, t.user?.email, t.priority]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Support &amp; Live Chat</h1>
          <p className="text-zinc-500 text-sm">
            Reply live to storefront/customer chats and manage support tickets in one place.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-zinc-100 dark:bg-zinc-900 p-1 border border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setActiveTab('live_chat')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${activeTab === 'live_chat'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
            >
              <MessageSquare className="h-4 w-4" />
              Live Chat
              {unreadChatsCount > 0 && (
                <span className="rounded-full bg-orange-500 text-white text-xs px-1.5 py-0.5 font-bold">
                  {unreadChatsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tickets')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${activeTab === 'tickets'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
            >
              <LifeBuoy className="h-4 w-4" />
              Support Tickets
              {openTicketsCount > 0 && (
                <span className="rounded-full bg-blue-600 text-white text-xs px-1.5 py-0.5 font-bold">
                  {openTicketsCount}
                </span>
              )}
            </button>
          </div>

          <button
            onClick={() => { loadSessions(); loadTickets(); }}
            className="btn-secondary py-1.5"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>
      </div>

      {activeTab === 'live_chat' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[80vh]">
          {/* Sessions List */}
          <div className="lg:col-span-4 card p-3 space-y-2 overflow-y-auto max-h-[80vh]">
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder="Search visitor..."
                  className="input-field pl-8 py-1.5 text-xs"
                />
              </div>
              <select value={chatFilter} onChange={(e) => setChatFilter(e.target.value)} className="input-field py-1.5 text-xs w-auto">
                <option value="all">All</option>
                <option value="unread">Unread</option>
              </select>
            </div>
            {filteredSessions.length === 0 ? (
              <div className="p-8 text-center text-zinc-500">
                <MessageSquare className="h-7 w-7 mx-auto mb-2 opacity-40" />
                No matching visitor chats.
              </div>
            ) : (
              filteredSessions.map((s) => (
                <button
                  key={s.session_id}
                  onClick={() => setActiveId(s.session_id)}
                  className={`w-full text-left rounded-lg p-3 border transition ${activeId === s.session_id
                    ? 'border-zinc-900 dark:border-zinc-500 bg-zinc-100 dark:bg-zinc-800'
                    : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                    }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold truncate">{s.visitor_name}</span>
                    {s.unread > 0 && (
                      <span className="rounded-full bg-orange-500 text-white text-xs font-bold px-2 py-0.5">
                        {s.unread}
                      </span>
                    )}
                  </div>
                  <p className="text-zinc-500 text-sm truncate mt-0.5">
                    {s.typing?.visitor ? (
                      <span className="text-emerald-600 font-semibold">typing...</span>
                    ) : (
                      s.last_message
                    )}
                  </p>
                </button>
              ))
            )}
          </div>

          {/* Active Conversation Thread */}
          <div className="lg:col-span-8 card flex flex-col max-h-[80vh]">
            {!activeSession ? (
              <div className="flex-1 flex items-center justify-center text-zinc-500">
                Select a conversation to reply live
              </div>
            ) : (
              <>
                <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold">{activeSession.visitor_name}</p>
                    <p className="text-zinc-500 text-sm">
                      {activeSession.visitor_email}
                      {activeSession.visitor_whatsapp && (
                        <>
                          {' • '}
                          <a
                            href={`https://wa.me/${String(activeSession.visitor_whatsapp).replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-600 font-semibold hover:underline"
                          >
                            WhatsApp: {activeSession.visitor_whatsapp}
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                  <span className="font-medium text-emerald-600 text-sm">
                    {visitorTyping ? '● Customer is typing...' : '● Live connected'}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {activeSession.messages.map((m) => (
                    <div key={m.id} className={`flex flex-col ${m.sender === 'admin' ? 'items-end' : 'items-start'}`}>
                      <span className="text-xs text-zinc-400 mb-0.5 px-1">
                        {m.sender === 'admin' ? 'You (Admin)' : m.visitor_name}
                      </span>
                      <div
                        className={`rounded-2xl px-3.5 py-2.5 max-w-[80%] leading-relaxed ${m.sender === 'admin'
                          ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 rounded-br-sm'
                          : 'bg-zinc-100 dark:bg-zinc-800 rounded-bl-sm'
                          }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  ))}

                  {visitorTyping && (
                    <div className="flex flex-col items-start animate-fade-in-up">
                      <span className="text-xs text-zinc-400 mb-0.5 px-1">
                        {activeSession.visitor_name} is typing...
                      </span>
                      <div className="rounded-2xl rounded-bl-sm bg-zinc-100 dark:bg-zinc-800 px-4 py-3 inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:-0.3s]" />
                        <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:-0.15s]" />
                        <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce" />
                      </div>
                    </div>
                  )}

                  <div ref={endRef} />
                </div>

                <form onSubmit={handleSendReply} className="p-3.5 border-t border-zinc-200 dark:border-zinc-800 flex gap-2">
                  <input
                    value={reply}
                    onChange={(e) => handleReplyChange(e.target.value)}
                    placeholder="Write a live reply to customer..."
                    className="input-field py-2"
                  />
                  <button disabled={sending} type="submit" className="btn-primary py-2">
                    <Send className="h-4 w-4" /> Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[540px]">
          <div className="lg:col-span-4 card p-3 space-y-2 overflow-y-auto max-h-[560px]">
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={ticketSearch}
                  onChange={(e) => setTicketSearch(e.target.value)}
                  placeholder="Search tickets..."
                  className="input-field pl-8 py-1.5 text-xs"
                />
              </div>
              <select value={ticketStatusFilter} onChange={(e) => setTicketStatusFilter(e.target.value)} className="input-field py-1.5 text-xs w-auto">
                <option value="">All</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            {filteredTickets.length === 0 ? (
              <div className="p-8 text-center text-zinc-500">
                <LifeBuoy className="h-7 w-7 mx-auto mb-2 opacity-40" />
                No matching support tickets.
              </div>
            ) : (
              filteredTickets.map((t) => (
                <button
                  key={t.id}
                  onClick={() => openTicket(t.id)}
                  className={`w-full text-left rounded-xl p-3 border transition ${selectedTicket?.id === t.id
                    ? 'border-zinc-900 dark:border-zinc-500 bg-zinc-100 dark:bg-zinc-800'
                    : 'border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                    }`}
                >
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-bold truncate">{t.subject}</span>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">
                    {t.ticket_number} • {t.user?.full_name || t.user?.email}
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">{formatDate(t.created_at)}</p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-8 card flex flex-col max-h-[560px]">
            {!selectedTicket ? (
              <div className="flex-1 flex items-center justify-center text-zinc-500">
                Select a support ticket to view &amp; reply
              </div>
            ) : (
              <>
                <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <h2 className="font-bold">{selectedTicket.subject}</h2>
                    <p className="text-xs text-zinc-500">
                      {selectedTicket.ticket_number} • Priority: {selectedTicket.priority}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={selectedTicket.status} />
                    <select
                      value={selectedTicket.status}
                      onChange={(e) => updateTicketStatus(e.target.value)}
                      className="input-field py-1 px-2 text-xs w-auto"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {(selectedTicket.support_messages || []).map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-2xl p-3.5 max-w-[85%] ${m.is_admin_reply
                        ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 ml-auto rounded-br-sm'
                        : 'bg-zinc-100 dark:bg-zinc-800 rounded-bl-sm'
                        }`}
                    >
                      <p className="text-xs opacity-70 font-semibold mb-1">
                        {m.is_admin_reply ? 'You (Admin)' : 'Customer'}
                      </p>
                      <p className="whitespace-pre-wrap">{m.message}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendTicketReply} className="p-3.5 border-t border-zinc-200 dark:border-zinc-800 flex gap-2">
                  <input
                    value={ticketReply}
                    onChange={(e) => setTicketReply(e.target.value)}
                    placeholder="Reply to customer ticket..."
                    className="input-field py-2"
                  />
                  <button disabled={sendingTicketReply} type="submit" className="btn-primary py-2">
                    <Send className="h-4 w-4" /> Reply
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
