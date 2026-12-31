'use client';

import { useEffect, useRef, useState } from 'react';
import Swal from 'sweetalert2';
import {
  Smartphone, Save, Settings, Plus, Trash2, Bold, Italic, List, ListOrdered,
} from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { useApp } from '@/contexts/AppContext';

const DEFAULT_METHODS_LIST = [
  {
    id: 'bkash',
    enabled: true,
    label: 'bKash',
    color: '#E2136E',
    number: '01700-000000',
    account_type: 'Personal (Send Money)',
    instruction: 'Open bKash app or dial *247#, choose **Send Money**, and send the exact order total.',
  },
  {
    id: 'nagad',
    enabled: true,
    label: 'Nagad',
    color: '#F6921E',
    number: '01700-000000',
    account_type: 'Personal (Send Money)',
    instruction: 'Open Nagad app or dial *167#, choose **Send Money**, and send the exact order total.',
  },
  {
    id: 'rocket',
    enabled: true,
    label: 'Rocket',
    color: '#8C3494',
    number: '01700-000000',
    account_type: 'Personal (Send Money)',
    instruction: 'Open Rocket app or dial *322#, choose **Send Money**, and send the exact order total.',
  },
  {
    id: 'upay',
    enabled: true,
    label: 'Upay',
    color: '#0052A5',
    number: '01700-000000',
    account_type: 'Personal (Send Money)',
    instruction: 'Open Upay app or dial *268#, choose **Send Money**, and send the exact order total.',
  },
];

function normalizePaymentMethods(raw) {
  if (!raw) return DEFAULT_METHODS_LIST;
  if (Array.isArray(raw)) return raw.length ? raw : DEFAULT_METHODS_LIST;
  if (typeof raw === 'object') {
    const entries = Object.entries(raw).map(([id, cfg]) => {
      const fallback = DEFAULT_METHODS_LIST.find((d) => d.id === id);
      return {
        id,
        enabled: cfg.enabled !== false,
        label: cfg.label || fallback?.label || id,
        color: cfg.color || fallback?.color || '#f97316',
        number: cfg.number || '',
        account_type: cfg.account_type || 'Personal (Send Money)',
        instruction: cfg.instruction || '',
      };
    });
    return entries.length ? entries : DEFAULT_METHODS_LIST;
  }
  return DEFAULT_METHODS_LIST;
}

function formatLabel(key) {
  return String(key || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function RichInstructionEditor({ value, onChange }) {
  const textareaRef = useRef(null);

  const insertFormat = (prefix, suffix = '') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const selected = value.slice(start, end) || 'text';
    const next = value.slice(0, start) + prefix + selected + suffix + value.slice(end);
    onChange(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  };

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#09090b] overflow-hidden">
      <div className="flex items-center gap-1 px-2.5 py-1.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70">
        <button type="button" onClick={() => insertFormat('**', '**')} title="Bold" className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => insertFormat('*', '*')} title="Italic" className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => insertFormat('\n• ')} title="Bullet List" className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
          <List className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => insertFormat('\n1. ')} title="Numbered Step" className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <span className="ml-auto text-[11px] text-zinc-400">Rich Checkout Instructions</span>
      </div>
      <textarea
        ref={textareaRef}
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Write step-by-step payment instructions for customers..."
        className="w-full bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-white focus:outline-none resize-y"
      />
    </div>
  );
}

export default function AdminSettingsPage() {
  const { notify, refreshSiteSettings } = useApp();
  const [settings, setSettings] = useState([]);
  const [methods, setMethods] = useState(DEFAULT_METHODS_LIST);
  const [savingPayments, setSavingPayments] = useState(false);

  const load = () => {
    apiFetch('/settings', { skipCache: true })
      .then((r) => {
        const list = r.data || [];
        setSettings(list);
        const pmRow = list.find((s) => s.key === 'payment_methods');
        if (pmRow?.value) {
          setMethods(normalizePaymentMethods(pmRow.value));
        }
      })
      .catch(() => {});
  };

  useEffect(() => { load(); }, []);

  const updateMethod = (idx, field, val) => {
    setMethods((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: val } : m)));
  };

  const addCustomMethod = async () => {
    const { value: name } = await Swal.fire({
      title: 'Add Payment Method',
      input: 'text',
      inputLabel: 'Payment Method Name (e.g., CellFin, Binance Pay, Dutch-Bangla Bank)',
      inputPlaceholder: 'Enter method name...',
      showCancelButton: true,
      confirmButtonColor: '#f97316',
      confirmButtonText: 'Add Method',
      inputValidator: (v) => (!v?.trim() ? 'Please enter a method name' : null),
    });
    if (!name) return;

    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || `method_${Date.now()}`;

    setMethods((prev) => [
      ...prev,
      {
        id: slug,
        enabled: true,
        label: name.trim(),
        color: '#2563eb',
        number: '',
        account_type: 'Personal (Send Money)',
        instruction: `Send the exact order total to our ${name.trim()} account and enter your sender number & Transaction ID (TrxID) below.`,
      },
    ]);
    notify(`${name.trim()} added — configure details & click Save!`);
  };

  const removeMethod = async (idx) => {
    const target = methods[idx];
    const res = await Swal.fire({
      title: `Remove "${target.label}"?`,
      text: 'Customers will no longer see this payment method at checkout after you save.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Remove',
    });
    if (!res.isConfirmed) return;
    setMethods((prev) => prev.filter((_, i) => i !== idx));
  };

  const savePaymentMethods = async (e) => {
    e.preventDefault();
    setSavingPayments(true);
    try {
      // Save as clean ordered array (checkout supports both array and legacy object)
      await apiFetch('/settings', {
        method: 'PUT',
        body: JSON.stringify({
          key: 'payment_methods',
          value: methods,
          group_name: 'payments',
          is_public: true,
        }),
      });
      notify('All payment methods saved!');
      refreshSiteSettings?.();
      load();
    } catch (err) {
      notify(err.message || 'Failed to save payment methods', 'error');
    } finally {
      setSavingPayments(false);
    }
  };

  const saveFormSetting = async (row, newValue) => {
    try {
      await apiFetch('/settings', {
        method: 'PUT',
        body: JSON.stringify({
          key: row.key,
          value: newValue,
          group_name: row.group_name,
          is_public: row.is_public,
        }),
      });
      notify(`"${formatLabel(row.key)}" updated!`);
      refreshSiteSettings?.();
      load();
    } catch (err) {
      notify(err.message || 'Save failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold flex items-center gap-2">
          <Settings className="h-5 w-5 text-orange-500" /> Platform &amp; Payment Settings
        </h1>
        <p className="text-sm text-zinc-500">
          Add, edit, or remove checkout payment methods and manage all platform settings with simple form controls.
        </p>
      </div>

      {/* Dynamic Payment Methods Builder */}
      <form onSubmit={savePaymentMethods} className="card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
          <div>
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-orange-500" /> Checkout Payment Methods
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Add any wallet or bank method, customize numbers &amp; instructions, or remove unused ones.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={addCustomMethod} className="btn-secondary py-2 px-4 text-sm">
              <Plus className="h-4 w-4" /> Add Payment Method
            </button>
            <button type="submit" disabled={savingPayments} className="btn-primary py-2 px-5 text-sm">
              <Save className="h-4 w-4" /> {savingPayments ? 'Saving...' : 'Save Payment Methods'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {methods.map((m, idx) => (
            <div
              key={`${m.id}-${idx}`}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <input
                    type="color"
                    value={m.color || '#f97316'}
                    onChange={(e) => updateMethod(idx, 'color', e.target.value)}
                    title="Badge color"
                    className="h-9 w-9 rounded-xl cursor-pointer border-0 bg-transparent p-0 shrink-0"
                  />
                  <input
                    value={m.label}
                    onChange={(e) => updateMethod(idx, 'label', e.target.value)}
                    className="font-extrabold text-base bg-transparent border-b border-transparent focus:border-orange-500 focus:outline-none w-full min-w-0"
                    placeholder="Method Name"
                  />
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(m.enabled)}
                      onChange={(e) => updateMethod(idx, 'enabled', e.target.checked)}
                      className="h-4 w-4 rounded accent-orange-500"
                    />
                    <span>Enabled</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => removeMethod(idx)}
                    title="Remove payment method"
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                    Account / Wallet Number
                  </label>
                  <input
                    value={m.number}
                    onChange={(e) => updateMethod(idx, 'number', e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="input-field py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                    Account Type
                  </label>
                  <input
                    value={m.account_type}
                    onChange={(e) => updateMethod(idx, 'account_type', e.target.value)}
                    placeholder="Personal (Send Money)"
                    className="input-field py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  Custom Checkout Instruction
                </label>
                <RichInstructionEditor
                  value={m.instruction || ''}
                  onChange={(val) => updateMethod(idx, 'instruction', val)}
                />
              </div>
            </div>
          ))}
        </div>
      </form>

      {/* Clean Form-Based Platform Settings (No Raw JSON!) */}
      <div className="space-y-4">
        <h2 className="text-base font-extrabold">Platform Configuration</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {settings
            .filter((s) => s.key !== 'payment_methods' && s.key !== 'site_analytics')
            .map((s) => (
              <FormSettingCard key={s.key} row={s} onSave={saveFormSetting} />
            ))}
        </div>
      </div>
    </div>
  );
}

function FormSettingCard({ row, onSave }) {
  const isObj = row.value && typeof row.value === 'object' && !Array.isArray(row.value);
  const [formVal, setFormVal] = useState(isObj ? { ...row.value } : row.value);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(row, formVal);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card p-5 space-y-4 flex flex-col justify-between">
      <div className="space-y-3.5">
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div>
            <h3 className="font-extrabold text-base">{formatLabel(row.key)}</h3>
            <span className="text-xs text-zinc-400 capitalize">{row.group_name} settings</span>
          </div>
          <button type="submit" disabled={saving} className="btn-primary py-1.5 px-4 text-sm">
            <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save'}
          </button>
        </div>

        {isObj ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.entries(formVal).map(([k, v]) => {
              if (typeof v === 'boolean') {
                return (
                  <label
                    key={k}
                    className="sm:col-span-2 flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 px-3.5 py-2.5 cursor-pointer"
                  >
                    <span className="text-sm font-semibold">{formatLabel(k)}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(v)}
                      onChange={(e) => setFormVal((p) => ({ ...p, [k]: e.target.checked }))}
                      className="h-4 w-4 accent-orange-500 rounded"
                    />
                  </label>
                );
              }
              if (typeof v === 'number') {
                return (
                  <div key={k}>
                    <label className="block text-xs font-semibold text-zinc-500 mb-1">{formatLabel(k)}</label>
                    <input
                      type="number"
                      step="any"
                      value={v}
                      onChange={(e) => setFormVal((p) => ({ ...p, [k]: Number(e.target.value) }))}
                      className="input-field py-2 text-sm"
                    />
                  </div>
                );
              }
              return (
                <div key={k} className={String(v || '').length > 40 ? 'sm:col-span-2' : ''}>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">{formatLabel(k)}</label>
                  <input
                    type="text"
                    value={v ?? ''}
                    onChange={(e) => setFormVal((p) => ({ ...p, [k]: e.target.value }))}
                    className="input-field py-2 text-sm"
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div>
            <label className="block text-xs font-semibold text-zinc-500 mb-1">Value</label>
            <input
              type="text"
              value={formVal ?? ''}
              onChange={(e) => setFormVal(e.target.value)}
              className="input-field py-2 text-sm"
            />
          </div>
        )}
      </div>
    </form>
  );
}
