'use client';

import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';

export default function AdminSupportPage() {
  const { notify } = useApp();
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');

  const load = () => apiFetch('/support?admin=true').then((r) => setTickets(r.data || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const open = async (id) => {
    const res = await apiFetch(`/support/${id}`);
    setSelected(res.data);
  };

  const sendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !selected) return;
    await apiFetch(`/support/${selected.id}/reply`, { method: 'POST', body: JSON.stringify({ message: reply, status: 'in_progress' }) });
    setReply('');
    notify('Reply sent');
    open(selected.id);
    load();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 card p-4 space-y-2">
        <h1 className="text-base font-extrabold text-slate-900 mb-2">Support Tickets</h1>
        {tickets.map((t) => (
          <button key={t.id} onClick={() => open(t.id)} className={`w-full text-left rounded-xl p-3 border text-xs ${selected?.id === t.id ? 'border-blue-500 bg-blue-50/50' : 'border-slate-100 hover:bg-slate-50'}`}>
            <div className="flex justify-between"><span className="font-bold text-slate-900">{t.subject}</span><StatusBadge status={t.status} /></div>
            <p className="text-[11px] text-slate-400 mt-0.5">{t.user?.email} • {t.ticket_number}</p>
          </button>
        ))}
      </div>

      <div className="lg:col-span-7 card p-5 flex flex-col min-h-[420px]">
        {!selected ? (
          <div className="flex-1 flex items-center justify-center text-xs text-slate-400">Select a support ticket</div>
        ) : (
          <>
            <div className="pb-3 border-b border-slate-100 flex justify-between items-center gap-2">
              <div><h2 className="text-sm font-bold">{selected.subject}</h2><p className="text-[11px] text-slate-400">{selected.user?.email}</p></div>
              <select
                value={selected.status}
                onChange={async (e) => {
                  await apiFetch(`/support/${selected.id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) });
                  notify('Status updated');
                  open(selected.id);
                  load();
                }}
                className="input-field py-1 text-xs w-36"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {(selected.support_messages || []).map((m) => (
                <div key={m.id} className={`rounded-xl p-3 text-xs max-w-[85%] ${m.is_admin_reply ? 'bg-blue-50 ml-auto' : 'bg-slate-100'}`}>
                  <p className="font-bold text-[11px] mb-1">{m.is_admin_reply ? 'Admin' : selected.user?.full_name}</p>
                  <p>{m.message}</p>
                </div>
              ))}
            </div>
            <form onSubmit={sendReply} className="pt-3 border-t border-slate-100 flex gap-2">
              <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write admin reply..." className="input-field text-xs" />
              <button type="submit" className="btn-primary text-xs"><Send className="h-3.5 w-3.5" /></button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
