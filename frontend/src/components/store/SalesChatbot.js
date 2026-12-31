'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, X, Send, Sparkles, PhoneCall } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { useApp } from '@/contexts/AppContext';

const WHATSAPP_NUMBER = '8801700000000';

const QUICK_PROMPTS = [
  'Gemini AI Pro (18 Months + 5TB, ৳200) details?',
  'How does Gmail activation work?',
  'Can I pay with bKash / Nagad?',
];

function buildAssistantHandoffMessage(recentText) {
  const q = recentText.toLowerCase();
  if (q.includes('gemini') || q.includes('200') || q.includes('5tb') || q.includes('18')) {
    return 'Google Gemini AI Pro (18 Months Personal Plan + 5TB Google One Storage) is ৳200 BDT. I am looking for a human assistant to join and help you right now — please wait a moment...';
  }
  if (q.includes('gmail') || q.includes('activ') || q.includes('login')) {
    return 'For Gemini AI Pro Personal Plan, Gmail login access is needed for activation (takes 15 mins – 3 working hours). I am looking for a human assistant to guide you live right now...';
  }
  if (q.includes('bkash') || q.includes('nagad') || q.includes('rocket') || q.includes('upay') || q.includes('pay')) {
    return 'We accept bKash, Nagad, Rocket, and Upay. I am connecting you with a human assistant right now — please hold on...';
  }
  return 'Thanks for your message! I am looking for a human assistant to connect with you right now — please wait a moment...';
}

function getOrCreateChatSession() {
  if (typeof window === 'undefined') return '';
  let sid = window.localStorage.getItem('bpt_live_chat_session');
  if (!sid) {
    sid = `chat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem('bpt_live_chat_session', sid);
  }
  return sid;
}

function TypingBubble({ label }) {
  return (
    <div className="flex flex-col items-start animate-fade-in-up">
      <span className="text-[12px] text-zinc-400 mb-0.5 px-1">{label}</span>
      <div className="rounded-2xl rounded-bl-sm bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-4 py-3 inline-flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:-0.3s]" />
        <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:-0.15s]" />
        <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce" />
      </div>
    </div>
  );
}

export default function SalesChatbot() {
  const { user, siteSettings } = useApp();
  const dynamicWhatsapp =
    String(siteSettings?.site_info?.whatsapp || siteSettings?.site_info?.phone || WHATSAPP_NUMBER).replace(/[^0-9]/g, '') ||
    WHATSAPP_NUMBER;
  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [lead, setLead] = useState({ name: '', email: '', whatsapp: '' });
  const [started, setStarted] = useState(false);
  const [messages, setMessages] = useState([]);
  const [localBotMsgs, setLocalBotMsgs] = useState([]);
  const [botTyping, setBotTyping] = useState(false);
  const [adminTyping, setAdminTyping] = useState(false);
  const [countdown, setCountdown] = useState(0); // 10s live countdown while looking for human assistant
  const [showOfflineWhatsapp, setShowOfflineWhatsapp] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const endRef = useRef(null);
  const handoffTimerRef = useRef(null);
  const offlineTimerRef = useRef(null);
  const lastTypingPingRef = useRef(0);
  const hasSentHandoffRef = useRef(false);
  const pendingTextsRef = useRef([]);

  useEffect(() => {
    const sid = getOrCreateChatSession();
    setSessionId(sid);
    try {
      const saved = JSON.parse(window.localStorage.getItem('bpt_live_chat_lead') || 'null');
      if (saved?.name && saved?.email && saved?.whatsapp) {
        setLead(saved);
        setStarted(true);
      } else if (user?.email) {
        setLead({ name: user.full_name || '', email: user.email || '', whatsapp: user.phone || '' });
      }
    } catch {
      // ignore
    }
  }, [user]);

  const fetchMessages = useCallback(async () => {
    if (!sessionId) return;
    try {
      const res = await apiFetch(`/chat/${sessionId}`, { skipCache: true });
      const data = res.data;
      const list = Array.isArray(data) ? data : data?.messages || [];
      const isAdmTyping = Boolean(data?.typing?.admin);

      setMessages(list);
      setAdminTyping(isAdmTyping);

      // If admin is typing or has replied, cancel offline notice & bot handoff
      const last = list[list.length - 1];
      if (isAdmTyping || last?.sender === 'admin') {
        setShowOfflineWhatsapp(false);
        setBotTyping(false);
        setCountdown(0);
        if (handoffTimerRef.current) clearTimeout(handoffTimerRef.current);
        if (offlineTimerRef.current) clearInterval(offlineTimerRef.current);
        if (last?.sender === 'admin') hasSentHandoffRef.current = false;
      }
    } catch {
      // ignore
    }
  }, [sessionId]);

  // Poll every 2 seconds for snappy two-way live chat & typing indicator
  useEffect(() => {
    if (!open || !sessionId || !started) return;
    fetchMessages();
    const timer = setInterval(fetchMessages, 2000);
    return () => clearInterval(timer);
  }, [open, sessionId, started, fetchMessages]);

  useEffect(() => {
    return () => {
      if (handoffTimerRef.current) clearTimeout(handoffTimerRef.current);
      if (offlineTimerRef.current) clearInterval(offlineTimerRef.current);
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, localBotMsgs, botTyping, adminTyping, showOfflineWhatsapp, open]);

  // Notify backend while visitor is typing (throttled every 2s)
  const handleInputChange = (val) => {
    setInput(val);
    if (!sessionId || !started) return;
    const now = Date.now();
    if (val.trim() && now - lastTypingPingRef.current > 1800) {
      lastTypingPingRef.current = now;
      apiFetch(`/chat/${sessionId}/typing`, {
        method: 'POST',
        body: JSON.stringify({ sender: 'visitor', isTyping: true }),
      }).catch(() => {});
    }
  };

  const startChat = (e) => {
    e.preventDefault();
    if (!lead.name.trim() || !lead.email.trim() || !lead.whatsapp.trim()) return;
    window.localStorage.setItem('bpt_live_chat_lead', JSON.stringify(lead));
    setStarted(true);
  };

  const sendLiveMessage = async (text) => {
    const clean = text.trim();
    if (!clean || !sessionId) return;
    setSending(true);
    setInput('');
    setShowOfflineWhatsapp(false);

    try {
      const res = await apiFetch('/chat/send', {
        method: 'POST',
        body: JSON.stringify({
          session_id: sessionId,
          name: lead.name,
          email: lead.email,
          whatsapp: lead.whatsapp,
          text: clean,
        }),
      });
      setMessages((prev) => [...prev, res.data]);
      pendingTextsRef.current.push(clean);

      // Show typing while customer might still be sending multiple messages;
      // wait 2.5s after their LAST message before sending ONE clean handoff response!
      if (!hasSentHandoffRef.current && !adminTyping) {
        setBotTyping(true);
        if (handoffTimerRef.current) clearTimeout(handoffTimerRef.current);
        handoffTimerRef.current = setTimeout(() => {
          setBotTyping(false);
          const combinedText = pendingTextsRef.current.join(' ');
          pendingTextsRef.current = [];
          hasSentHandoffRef.current = true;

          setLocalBotMsgs((prev) => [
            ...prev,
            {
              id: `handoff_${Date.now()}`,
              sender: 'assistant',
              text: buildAssistantHandoffMessage(combinedText),
              created_at: new Date().toISOString(),
            },
          ]);

          // Start live 10-second countdown -> when it hits 0s with no admin reply, show offline WhatsApp notice
          if (offlineTimerRef.current) clearInterval(offlineTimerRef.current);
          setCountdown(10);
          let remaining = 10;
          offlineTimerRef.current = setInterval(() => {
            remaining -= 1;
            setCountdown(remaining);
            if (remaining <= 0) {
              clearInterval(offlineTimerRef.current);
              setShowOfflineWhatsapp(true);
            }
          }, 1000);
        }, 2500);
      }
    } catch {
      setBotTyping(false);
      setShowOfflineWhatsapp(true);
    } finally {
      setSending(false);
    }
  };

  const combined = [...messages, ...localBotMsgs].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 w-[350px] sm:w-[390px] rounded-2xl bg-white dark:bg-[#111114] text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[580px] animate-scale-in">
          {/* Header */}
          <div className="px-4 py-3.5 bg-zinc-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-orange-500 text-white flex items-center justify-center">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="font-bold leading-tight">Live Support Chat</p>
                <p className="text-[12px] text-emerald-400 flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  {adminTyping ? 'Support Admin is typing...' : 'Ask before buying'}
                </p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="text-zinc-400 hover:text-white p-1">
              <X className="h-5 w-5" />
            </button>
          </div>

          {!started ? (
            <form onSubmit={startChat} className="p-5 space-y-3.5">
              <div>
                <p className="font-bold text-lg">Start a Live Chat</p>
                <p className="text-zinc-500 mt-0.5">
                  Enter your Name, Email &amp; WhatsApp number to chat with our team before buying.
                </p>
              </div>
              <input required value={lead.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} placeholder="Your Full Name *" className="input-field" />
              <input type="email" required value={lead.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} placeholder="Your Email Address *" className="input-field" />
              <input required value={lead.whatsapp} onChange={(e) => setLead({ ...lead, whatsapp: e.target.value })} placeholder="WhatsApp Number (+8801...) *" className="input-field" />
              <button type="submit" className="w-full rounded-xl bg-orange-500 hover:bg-orange-600 text-white py-3 font-bold transition">
                Start Live Chat
              </button>
            </form>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-zinc-50/70 dark:bg-[#09090B]">
                <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-3">
                  Hi <strong>{lead.name}</strong>! 👋 Ask us anything about Gemini AI Pro (18M + 5TB, ৳200) or any product.
                </div>

                {messages.length === 0 && (
                  <div className="flex flex-col gap-2">
                    {QUICK_PROMPTS.map((p) => (
                      <button
                        key={p}
                        onClick={() => sendLiveMessage(p)}
                        className="text-left rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-orange-400 px-3 py-2 font-medium transition"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}

                {combined.map((m) => (
                  <div key={m.id} className={`flex flex-col ${m.sender === 'visitor' ? 'items-end' : 'items-start'}`}>
                    <span className="text-[12px] text-zinc-400 mb-0.5 px-1">
                      {m.sender === 'admin' ? 'Support Admin' : m.sender === 'assistant' ? 'Assistant' : 'You'}
                    </span>
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 max-w-[88%] leading-relaxed ${
                        m.sender === 'visitor'
                          ? 'bg-orange-500 text-white rounded-br-sm'
                          : m.sender === 'assistant'
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-100 border border-blue-200 dark:border-blue-800 rounded-bl-sm'
                          : 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-700 rounded-bl-sm'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}

                {/* Live 10s Countdown Pill while connecting to human assistant */}
                {countdown > 0 && !adminTyping && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3.5 py-1.5 text-[14px] font-semibold text-amber-800 dark:text-amber-300 animate-fade-in-up">
                    <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                    <span>Connecting to human assistant... {countdown}s</span>
                  </div>
                )}

                {/* Live Typing Indicator (Admin typing takes priority, otherwise Assistant typing) */}
                {adminTyping ? (
                  <TypingBubble label="Support Admin is typing..." />
                ) : botTyping ? (
                  <TypingBubble label="Assistant is typing..." />
                ) : null}

                {/* Delayed Offline Notice + Direct WhatsApp Button */}
                {showOfflineWhatsapp && !adminTyping && (
                  <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-3.5 space-y-2.5 animate-fade-in-up">
                    <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                      Our admin is currently offline or busy right now. For an immediate reply, message us directly on WhatsApp!
                    </p>
                    <a
                      href={`https://wa.me/${dynamicWhatsapp}?text=${encodeURIComponent(`Hi, I am ${lead.name} (${lead.email}). I need help with BuyPremiumTools.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 font-bold transition"
                    >
                      <PhoneCall className="h-4 w-4" /> Contact on WhatsApp
                    </a>
                  </div>
                )}

                <div ref={endRef} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendLiveMessage(input);
                }}
                className="p-3 border-t border-zinc-200 dark:border-zinc-800 flex gap-2 bg-white dark:bg-[#111114]"
              >
                <input
                  value={input}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="Type your message..."
                  className="input-field py-2"
                />
                <button disabled={sending} type="submit" className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 transition disabled:opacity-50">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-full bg-zinc-900 hover:bg-orange-500 text-white px-5 py-3 font-bold shadow-lg transition-colors"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span>{open ? 'Close Chat' : 'Live Chat'}</span>
      </button>
    </div>
  );
}
