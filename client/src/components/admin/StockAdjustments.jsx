import { useCallback, useEffect, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  ShieldAlert,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  adjustStock,
  damageStock,
  fetchRolls,
} from '../../api/inventoryApi';
import { extractErrorMessage } from '../../api/client';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate, formatMetres } from '../../utils/format';
import { useToast } from '../ui/ToastProvider';
import StatusBadge from '../ui/StatusBadge';
import { TableSkeleton } from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';
import EmptyState from '../ui/EmptyState';
import Pagination from '../ui/Pagination';

export default function StockAdjustments() {
  const { showToast } = useToast();

  const [rolls, setRolls] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('AVAILABLE');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Adjust modal
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [newLength, setNewLength] = useState('');
  const [adjustNote, setAdjustNote] = useState('');
  const [adjustError, setAdjustError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Damage modal
  const [damageTarget, setDamageTarget] = useState(null);
  const [damageNote, setDamageNote] = useState('');

  const debouncedSearch = useDebounce(search, 300);

  const loadRolls = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchRolls({
        search: debouncedSearch,
        status,
        page,
        limit: 20,
      });
      setRolls(data.items || []);
      setPagination(
        data.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 }
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, page]);

  useEffect(() => {
    loadRolls();
  }, [loadRolls]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status]);

  function openAdjustModal(roll) {
    setAdjustTarget(roll);
    setNewLength(String(roll.remainingLength));
    setAdjustNote('');
    setAdjustError('');
  }

  function openDamageModal(roll) {
    setDamageTarget(roll);
    setDamageNote('');
  }

  async function handleAdjustSubmit(e) {
    e.preventDefault();
    const num = Number(newLength);
    if (newLength === '' || Number.isNaN(num) || num < 0) {
      setAdjustError('Adjusted length must be 0 metres or greater.');
      return;
    }
    if (adjustNote.trim().length < 3) {
      setAdjustError('Please enter a mandatory audit reason (at least 3 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await adjustStock({
        rollId: adjustTarget._id,
        newLength: num,
        note: adjustNote.trim(),
      });
      showToast({
        type: 'success',
        title: 'Roll Adjusted',
        message: res.message,
      });
      setAdjustTarget(null);
      loadRolls();
    } catch (err) {
      setAdjustError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDamageSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await damageStock({
        rollId: damageTarget._id,
        note: damageNote.trim() || 'Marked as damaged / unusable',
      });
      showToast({
        type: 'success',
        title: 'Roll Marked Damaged',
        message: res.message,
      });
      setDamageTarget(null);
      loadRolls();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action Failed',
        message: extractErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Stock Adjustments & Damage Control
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Reconcile physical roll lengths with a mandatory audit reason or write off damaged rolls from available inventory.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Roll ID (e.g. MB-DS-0001-0001) or PO reference..."
            aria-label="Search rolls"
            className="w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-10 pr-3 py-2 text-sm focus:bg-white focus-ring"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter rolls by status"
          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm focus:bg-white focus-ring"
        >
          <option value="AVAILABLE">Available Rolls</option>
          <option value="CONSUMED">Consumed Rolls</option>
          <option value="DAMAGED">Damaged Rolls</option>
          <option value="ALL">All Rolls</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadRolls} />
      ) : rolls.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="No rolls found"
          description="Try searching another Roll ID or switching roll status filter."
        />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 text-left font-semibold">Roll ID</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Product</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Vendor</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Remaining / Orig</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Received</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Status</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rolls.map((roll) => (
                  <tr key={roll._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-900">
                      {roll.rollId}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs text-blue-700 font-medium">
                        {roll.product?.sku}
                      </span>
                      <p className="text-slate-900 font-medium text-xs sm:text-sm">
                        {roll.product?.name}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {roll.vendor?.name || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs">
                      <span className="font-bold text-slate-900">
                        {formatMetres(roll.remainingLength)}
                      </span>{' '}
                      <span className="text-slate-400">
                        / {formatMetres(roll.originalLength)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {formatDate(roll.receivedAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={roll.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {roll.status !== 'DAMAGED' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openAdjustModal(roll)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-ring"
                          >
                            Adjust Length
                          </button>
                          {roll.status === 'AVAILABLE' && (
                            <button
                              type="button"
                              onClick={() => openDamageModal(roll)}
                              className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 focus-ring"
                            >
                              Mark Damaged
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Written Off</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-200">
            {rolls.map((roll) => (
              <div key={roll._id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-900">
                    {roll.rollId}
                  </span>
                  <StatusBadge status={roll.status} />
                </div>
                <p className="text-sm font-medium text-slate-900">
                  {roll.product?.sku} — {roll.product?.name}
                </p>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>
                    Remaining: <strong>{formatMetres(roll.remainingLength)}</strong>
                  </span>
                  <span>{roll.vendor?.name}</span>
                </div>
                {roll.status !== 'DAMAGED' && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openAdjustModal(roll)}
                      className="flex-1 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700"
                    >
                      Adjust Length
                    </button>
                    {roll.status === 'AVAILABLE' && (
                      <button
                        type="button"
                        onClick={() => openDamageModal(roll)}
                        className="flex-1 rounded-lg border border-rose-200 py-1.5 text-xs font-medium text-rose-700"
                      >
                        Mark Damaged
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Adjust Roll Modal */}
      {adjustTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Adjust Roll {adjustTarget.rollId}
              </h2>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAdjustSubmit} className="p-6 space-y-4">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                Current recorded length:{' '}
                <strong className="text-slate-900">
                  {formatMetres(adjustTarget.remainingLength)}
                </strong>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  New Remaining Length (m) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newLength}
                  onChange={(e) => {
                    setNewLength(e.target.value);
                    setAdjustError('');
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mandatory Audit Reason *
                </label>
                <textarea
                  rows={3}
                  value={adjustNote}
                  onChange={(e) => {
                    setAdjustNote(e.target.value);
                    setAdjustError('');
                  }}
                  placeholder="e.g. Cycle count physical measurement discrepancy"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                />
              </div>
              {adjustError && (
                <p className="text-xs text-rose-600">{adjustError}</p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {submitting ? 'Updating...' : 'Confirm Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Damage Confirmation Modal */}
      {damageTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-700">
                <ShieldAlert className="h-5 w-5" />
                <h2 className="text-base font-bold">Mark Roll Damaged</h2>
              </div>
              <button
                type="button"
                onClick={() => setDamageTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleDamageSubmit} className="p-6 space-y-4">
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-900 flex gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span>
                  Roll <strong className="font-mono">{damageTarget.rollId}</strong> (
                  {formatMetres(damageTarget.remainingLength)}) will be marked{' '}
                  <strong>DAMAGED</strong> and excluded from available inventory and valuation.
                </span>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Damage Reason / Inspection Note
                </label>
                <textarea
                  rows={3}
                  value={damageNote}
                  onChange={(e) => setDamageNote(e.target.value)}
                  placeholder="e.g. Adhesive edge contamination / core crushed in transit"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDamageTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {submitting ? 'Writing Off...' : 'Mark as Damaged'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
