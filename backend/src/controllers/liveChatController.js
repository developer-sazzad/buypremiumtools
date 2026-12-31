import supabase from '../config/supabase.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess } from '../utils/response.js';

const CHAT_PREFIX = 'LIVECHAT:';

// In-memory live typing tracker: sessionId -> { visitorUntil, adminUntil }
const typingState = new Map();

function getTypingFlags(sessionId) {
  const now = Date.now();
  const entry = typingState.get(sessionId);
  if (!entry) return { visitor: false, admin: false };
  return {
    visitor: (entry.visitorUntil || 0) > now,
    admin: (entry.adminUntil || 0) > now,
  };
}

function parseRow(row) {
  let payload = { sender: 'visitor', text: row.message, whatsapp: '' };
  try {
    const parsed = JSON.parse(row.message);
    if (parsed && typeof parsed.text === 'string') payload = parsed;
  } catch {
    // plain text fallback
  }
  return {
    id: row.id,
    session_id: String(row.subject || '').replace(CHAT_PREFIX, ''),
    visitor_name: row.name,
    visitor_email: row.email,
    visitor_whatsapp: payload.whatsapp || '',
    sender: payload.sender || 'visitor',
    sender_name: payload.sender_name || row.name,
    text: payload.text || '',
    created_at: row.created_at,
  };
}

// Public / Admin: update live typing indicator (4-second TTL)
export const setChatTyping = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const sender = req.body.sender === 'admin' ? 'admin' : 'visitor';
  const isTyping = Boolean(req.body.isTyping);
  if (!sessionId) throw new AppError('sessionId is required', 400);

  const current = typingState.get(sessionId) || { visitorUntil: 0, adminUntil: 0 };
  const until = isTyping ? Date.now() + 4500 : 0;
  if (sender === 'admin') current.adminUntil = until;
  else current.visitorUntil = until;

  typingState.set(sessionId, current);
  return sendSuccess(res, getTypingFlags(sessionId));
});

// Public: visitor sends a live chat message
export const sendVisitorChatMessage = asyncHandler(async (req, res) => {
  const sessionId = String(req.body.session_id || '').trim();
  const name = String(req.body.name || req.user?.full_name || 'Guest Visitor').trim();
  const email = String(req.body.email || req.user?.email || 'guest@visitor.local').trim();
  const whatsapp = String(req.body.whatsapp || req.user?.phone || '').trim();
  const text = String(req.body.text || '').trim();

  if (!sessionId || !text) {
    throw new AppError('session_id and message text are required.', 400);
  }

  // Clear visitor typing flag on send
  const st = typingState.get(sessionId);
  if (st) st.visitorUntil = 0;

  const { data, error } = await supabase
    .from('contact_messages')
    .insert({
      name,
      email,
      subject: `${CHAT_PREFIX}${sessionId}`,
      message: JSON.stringify({ sender: 'visitor', sender_name: name, whatsapp, text }),
      status: 'new',
    })
    .select('*')
    .single();

  if (error) throw new AppError('Failed to send live chat message', 500);
  return sendSuccess(res, parseRow(data), 'Message sent', 201);
});

// Public: visitor polls messages + live admin typing state
export const getVisitorChatMessages = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  if (!sessionId) throw new AppError('sessionId is required', 400);

  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .eq('subject', `${CHAT_PREFIX}${sessionId}`)
    .order('created_at', { ascending: true });

  if (error) throw new AppError('Failed to load chat messages', 500);
  return sendSuccess(res, {
    messages: (data || []).map(parseRow),
    typing: getTypingFlags(sessionId),
  });
});

// Admin: list all live chat sessions grouped by session_id + visitor typing flags
export const listAdminLiveChats = asyncHandler(async (_req, res) => {
  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .like('subject', `${CHAT_PREFIX}%`)
    .order('created_at', { ascending: true })
    .limit(500);

  if (error) throw new AppError('Failed to fetch live chats', 500);

  const sessionsMap = new Map();
  for (const row of data || []) {
    const msg = parseRow(row);
    if (!sessionsMap.has(msg.session_id)) {
      sessionsMap.set(msg.session_id, {
        session_id: msg.session_id,
        visitor_name: msg.visitor_name,
        visitor_email: msg.visitor_email,
        visitor_whatsapp: msg.visitor_whatsapp || '',
        last_message: msg.text,
        last_at: msg.created_at,
        unread: row.status === 'new' && msg.sender === 'visitor' ? 1 : 0,
        typing: getTypingFlags(msg.session_id),
        messages: [msg],
      });
    } else {
      const s = sessionsMap.get(msg.session_id);
      s.messages.push(msg);
      if (msg.visitor_whatsapp && !s.visitor_whatsapp) s.visitor_whatsapp = msg.visitor_whatsapp;
      s.last_message = msg.text;
      s.last_at = msg.created_at;
      if (row.status === 'new' && msg.sender === 'visitor') s.unread += 1;
    }
  }

  const list = Array.from(sessionsMap.values()).sort(
    (a, b) => new Date(b.last_at).getTime() - new Date(a.last_at).getTime()
  );

  return sendSuccess(res, list);
});

// Admin: reply to a live visitor chat session
export const replyAdminLiveChat = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const text = String(req.body.text || '').trim();
  if (!sessionId || !text) throw new AppError('Reply text is required', 400);

  const st = typingState.get(sessionId);
  if (st) st.adminUntil = 0;

  await supabase
    .from('contact_messages')
    .update({ status: 'replied' })
    .eq('subject', `${CHAT_PREFIX}${sessionId}`);

  const { data, error } = await supabase
    .from('contact_messages')
    .insert({
      name: req.user?.full_name || 'Support Admin',
      email: req.user?.email || 'support@buypremiumtools.com',
      subject: `${CHAT_PREFIX}${sessionId}`,
      message: JSON.stringify({
        sender: 'admin',
        sender_name: req.user?.full_name || 'Support Team',
        text,
      }),
      status: 'replied',
    })
    .select('*')
    .single();

  if (error) throw new AppError('Failed to send admin reply', 500);
  return sendSuccess(res, parseRow(data), 'Reply sent', 201);
});

// Customer: fetch all live chat sessions linked to the logged-in customer's email
export const getCustomerLiveChats = asyncHandler(async (req, res) => {
  const email = String(req.user?.email || '').trim().toLowerCase();
  if (!email) return sendSuccess(res, []);

  // Find session IDs where this customer sent a message
  const { data: ownRows, error: findErr } = await supabase
    .from('contact_messages')
    .select('subject')
    .ilike('email', email)
    .like('subject', `${CHAT_PREFIX}%`)
    .order('created_at', { ascending: false })
    .limit(100);

  if (findErr) throw new AppError('Failed to load customer chats', 500);

  const sessionSubjects = Array.from(new Set((ownRows || []).map((r) => r.subject).filter(Boolean)));
  if (sessionSubjects.length === 0) return sendSuccess(res, []);

  const { data: allRows, error } = await supabase
    .from('contact_messages')
    .select('*')
    .in('subject', sessionSubjects)
    .order('created_at', { ascending: true });

  if (error) throw new AppError('Failed to load chat threads', 500);

  const sessionsMap = new Map();
  for (const row of allRows || []) {
    const msg = parseRow(row);
    if (!sessionsMap.has(msg.session_id)) {
      sessionsMap.set(msg.session_id, {
        session_id: msg.session_id,
        visitor_name: msg.visitor_name,
        visitor_email: msg.visitor_email,
        last_message: msg.text,
        last_at: msg.created_at,
        has_admin_reply: msg.sender === 'admin',
        typing: getTypingFlags(msg.session_id),
        messages: [msg],
      });
    } else {
      const s = sessionsMap.get(msg.session_id);
      s.messages.push(msg);
      s.last_message = msg.text;
      s.last_at = msg.created_at;
      if (msg.sender === 'admin') s.has_admin_reply = true;
    }
  }

  const list = Array.from(sessionsMap.values()).sort(
    (a, b) => new Date(b.last_at).getTime() - new Date(a.last_at).getTime()
  );

  return sendSuccess(res, list);
});

// Admin: real-time notification summary (unread live chats + open support tickets)
export const getAdminSupportNotifications = asyncHandler(async (_req, res) => {
  const [chatsRes, ticketsRes] = await Promise.all([
    supabase
      .from('contact_messages')
      .select('*')
      .like('subject', `${CHAT_PREFIX}%`)
      .eq('status', 'new')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('support_tickets')
      .select('id, ticket_number, subject, status, priority, created_at, user:profiles(full_name, email)')
      .in('status', ['open', 'in_progress'])
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  const chatItems = [];
  const seenSessions = new Set();
  for (const row of chatsRes.data || []) {
    const msg = parseRow(row);
    if (msg.sender !== 'visitor') continue;
    if (seenSessions.has(msg.session_id)) continue;
    seenSessions.add(msg.session_id);
    chatItems.push({
      id: `chat-${msg.session_id}`,
      type: 'live_chat',
      session_id: msg.session_id,
      title: `Live Chat: ${msg.visitor_name}`,
      message: msg.text,
      created_at: msg.created_at,
      link: '/admin/live-chat',
    });
  }

  const ticketItems = (ticketsRes.data || []).map((t) => ({
    id: `ticket-${t.id}`,
    type: 'support_ticket',
    ticket_id: t.id,
    title: `Ticket ${t.ticket_number}: ${t.subject}`,
    message: `${t.user?.full_name || t.user?.email || 'Customer'} • ${t.priority} priority`,
    created_at: t.created_at,
    link: '/admin/live-chat?tab=tickets',
  }));

  const items = [...chatItems, ...ticketItems].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return sendSuccess(res, {
    unread_chats: chatItems.length,
    open_tickets: ticketItems.length,
    total_count: items.length,
    items: items.slice(0, 15),
  });
});
