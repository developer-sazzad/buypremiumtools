'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Search, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, X,
} from 'lucide-react';

/**
 * WordPress-style list table hook (Search, Filter, Bulk Actions dropdown + Apply, Pagination)
 * styled in BuyPremium.AI's modern light/dark design system.
 */
export function useAdminTable(items = [], { searchFields = [], initialPerPage = 10, getId = (r) => r.id } = {}) {
  const [search, setSearch] = useState('');
  const [filterValues, setFilterValues] = useState({});
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(initialPerPage);
  const [selectedIds, setSelectedIds] = useState([]);

  const setFilter = (key, val) => {
    setFilterValues((prev) => ({ ...prev, [key]: val }));
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setFilterValues({});
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (items || []).filter((item) => {
      for (const [key, val] of Object.entries(filterValues)) {
        if (!val) continue;
        const raw = typeof key === 'string' && key.includes('.')
          ? key.split('.').reduce((acc, k) => acc?.[k], item)
          : item?.[key];
        if (String(raw ?? '').toLowerCase() !== String(val).toLowerCase()) return false;
      }

      if (!q) return true;
      if (searchFields.length === 0) {
        return JSON.stringify(item).toLowerCase().includes(q);
      }
      return searchFields.some((field) => {
        const val = typeof field === 'function'
          ? field(item)
          : String(field).split('.').reduce((acc, k) => acc?.[k], item);
        return String(val ?? '').toLowerCase().includes(q);
      });
    });
  }, [items, search, filterValues, searchFields]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginated = useMemo(() => {
    const start = (safePage - 1) * perPage;
    return filtered.slice(start, start + perPage);
  }, [filtered, safePage, perPage]);

  const pageIds = useMemo(() => paginated.map(getId), [paginated, getId]);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleRow = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const clearSelection = () => setSelectedIds([]);

  const selectedItems = useMemo(
    () => (items || []).filter((item) => selectedIds.includes(getId(item))),
    [items, selectedIds, getId]
  );

  return {
    search,
    setSearch: (v) => { setSearch(v); setPage(1); },
    filterValues,
    setFilter,
    resetFilters,
    filtered,
    paginated,
    page: safePage,
    setPage,
    perPage,
    setPerPage: (n) => { setPerPage(Number(n)); setPage(1); },
    total,
    totalPages,
    selectedIds,
    selectedItems,
    allPageSelected,
    toggleRow,
    toggleSelectAllPage,
    clearSelection,
  };
}

/**
 * WordPress-style Table Top Bar (Bulk Actions dropdown + Apply | Filter dropdowns + Filter | Search + Search button)
 * designed seamlessly in BuyPremium.AI's modern aesthetic.
 */
export function AdminTableToolbar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [],
  perPage,
  onPerPageChange,
  selectedCount = 0,
  bulkActions = [],
  onClearSelection,
  rightSlot = null,
}) {
  const [selectedBulkIdx, setSelectedBulkIdx] = useState('');
  const [draftSearch, setDraftSearch] = useState(search || '');
  const [draftFilters, setDraftFilters] = useState(() =>
    Object.fromEntries(filters.map((f) => [f.key, f.value || '']))
  );

  useEffect(() => {
    setDraftSearch(search || '');
  }, [search]);

  useEffect(() => {
    setDraftFilters(Object.fromEntries(filters.map((f) => [f.key, f.value || ''])));
  }, [filters.map((f) => `${f.key}:${f.value || ''}`).join('|')]);

  const handleApplyBulk = () => {
    if (selectedBulkIdx === '' || selectedCount === 0) return;
    const action = bulkActions[Number(selectedBulkIdx)];
    if (action?.onClick) {
      action.onClick();
      setSelectedBulkIdx('');
    }
  };

  const handleApplyFilters = () => {
    for (const f of filters) {
      f.onChange(draftFilters[f.key] ?? '');
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onSearchChange(draftSearch);
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/90 dark:border-zinc-800 p-3.5 space-y-3 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: WordPress-Style Bulk Actions + Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          {bulkActions.length > 0 && (
            <div className="inline-flex items-center gap-1.5">
              <select
                value={selectedBulkIdx}
                onChange={(e) => setSelectedBulkIdx(e.target.value)}
                className="input-field py-1.5 px-3 text-sm w-auto min-w-[145px]"
                aria-label="Bulk actions"
              >
                <option value="">Bulk actions{selectedCount > 0 ? ` (${selectedCount})` : ''}</option>
                {bulkActions.map((act, idx) => (
                  <option key={act.label} value={String(idx)}>
                    {act.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={selectedBulkIdx === '' || selectedCount === 0}
                onClick={handleApplyBulk}
                className="btn-secondary py-1.5 px-3.5 text-sm font-semibold disabled:opacity-45"
              >
                Apply
              </button>
              {selectedCount > 0 && onClearSelection && (
                <button
                  type="button"
                  onClick={onClearSelection}
                  className="text-xs font-semibold text-orange-600 hover:underline px-1"
                >
                  Clear ({selectedCount})
                </button>
              )}
            </div>
          )}

          {filters.length > 0 && (
            <div className="inline-flex flex-wrap items-center gap-1.5 pl-0 sm:pl-2 sm:border-l border-zinc-200 dark:border-zinc-800">
              {filters.map((f) => (
                <select
                  key={f.key}
                  value={draftFilters[f.key] ?? ''}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setDraftFilters((prev) => ({ ...prev, [f.key]: nextVal }));
                    f.onChange(nextVal);
                  }}
                  className="input-field py-1.5 px-3 text-sm w-auto min-w-[135px]"
                >
                  {f.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ))}
              <button
                type="button"
                onClick={handleApplyFilters}
                className="btn-secondary py-1.5 px-3.5 text-sm font-semibold"
              >
                Filter
              </button>
            </div>
          )}
        </div>

        {/* Right: Search Input + Search Button + Per-Page */}
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="inline-flex items-center gap-1.5">
            <div className="relative">
              <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={draftSearch}
                onChange={(e) => {
                  setDraftSearch(e.target.value);
                  onSearchChange(e.target.value);
                }}
                placeholder={searchPlaceholder}
                className="input-field pl-9 pr-7 py-1.5 text-sm w-48 sm:w-56"
              />
              {draftSearch && (
                <button
                  type="button"
                  onClick={() => { setDraftSearch(''); onSearchChange(''); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button type="submit" className="btn-secondary py-1.5 px-3.5 text-sm font-semibold">
              Search
            </button>
          </form>

          {onPerPageChange && (
            <select
              value={perPage}
              onChange={(e) => onPerPageChange(Number(e.target.value))}
              className="input-field py-1.5 px-2.5 text-sm w-auto"
              title="Items per page"
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
          )}
          {rightSlot}
        </div>
      </div>
    </div>
  );
}

/**
 * WordPress-style Compact Pagination Footer: "X items | « ‹ [1] of N › »"
 */
export function AdminTablePagination({ page, totalPages, total, perPage, onPageChange }) {
  const [jumpVal, setJumpVal] = useState(String(page));

  useEffect(() => {
    setJumpVal(String(page));
  }, [page]);

  if (total === 0) return null;
  const from = (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);

  return (
    <div className="px-4 py-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-500 bg-zinc-50/50 dark:bg-zinc-900/30">
      <span>
        Showing <strong className="text-zinc-900 dark:text-white">{from}–{to}</strong> of{' '}
        <strong className="text-zinc-900 dark:text-white">{total}</strong> {total === 1 ? 'item' : 'items'}
      </span>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(1)}
          title="First page"
          className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex items-center justify-center disabled:opacity-40 hover:border-orange-400 transition"
        >
          <ChevronsLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          title="Previous page"
          className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex items-center justify-center disabled:opacity-40 hover:border-orange-400 transition"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const n = Math.max(1, Math.min(totalPages, Number(jumpVal) || 1));
            onPageChange(n);
          }}
          className="inline-flex items-center gap-1.5 px-1"
        >
          <input
            value={jumpVal}
            onChange={(e) => setJumpVal(e.target.value)}
            className="w-11 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-center text-sm font-bold text-zinc-900 dark:text-white focus:border-orange-500 focus:outline-none"
          />
          <span>of <strong className="text-zinc-900 dark:text-white">{totalPages}</strong></span>
        </form>

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          title="Next page"
          className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex items-center justify-center disabled:opacity-40 hover:border-orange-400 transition"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(totalPages)}
          title="Last page"
          className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex items-center justify-center disabled:opacity-40 hover:border-orange-400 transition"
        >
          <ChevronsRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
