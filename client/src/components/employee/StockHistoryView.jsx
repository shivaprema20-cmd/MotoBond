import { useCallback, useEffect, useState } from 'react';
import { History, Filter, RotateCcw } from 'lucide-react';
import { fetchProducts, fetchTransactions } from '../../api/inventoryApi';
import { extractErrorMessage } from '../../api/client';
import { formatDateTime, formatMetres } from '../../utils/format';
import StatusBadge from '../ui/StatusBadge';
import { TableSkeleton } from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';
import EmptyState from '../ui/EmptyState';
import Pagination from '../ui/Pagination';

const TX_TYPES = ['ALL', 'RECEIPT', 'CUT', 'ADJUSTMENT', 'DAMAGE'];

export default function StockHistoryView() {
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [type, setType] = useState('ALL');
  const [productId, setProductId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProducts({ activeOnly: 'all', limit: 300 })
      .then((d) => setProducts(d.items || []))
      .catch(() => {});
  }, []);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchTransactions({
        type,
        productId: productId || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page,
        limit: 20,
      });
      setTransactions(data.items || []);
      setPagination(
        data.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 }
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [type, productId, startDate, endDate, page]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    setPage(1);
  }, [type, productId, startDate, endDate]);

  function resetFilters() {
    setType('ALL');
    setProductId('');
    setStartDate('');
    setEndDate('');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Stock Movement History
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete audit ledger of every tape receipt, cut, adjustment, and damage event.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label
              htmlFor="tx-type"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Transaction Type
            </label>
            <div className="relative">
              <Filter className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="tx-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-8 pr-3 py-2 text-sm text-slate-900 focus:bg-white focus-ring"
              >
                {TX_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t === 'ALL' ? 'All Movement Types' : t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="tx-product"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Product
            </label>
            <select
              id="tx-product"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:bg-white focus-ring"
            >
              <option value="">All Products</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.sku} — {p.name} {!p.isActive ? '(Inactive)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tx-start"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              From Date
            </label>
            <input
              id="tx-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:bg-white focus-ring"
            />
          </div>

          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label
                htmlFor="tx-end"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                To Date
              </label>
              <input
                id="tx-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:bg-white focus-ring"
              />
            </div>
            {(type !== 'ALL' || productId || startDate || endDate) && (
              <button
                type="button"
                onClick={resetFilters}
                title="Reset filters"
                aria-label="Reset filters"
                className="rounded-lg border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50 focus-ring"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadHistory} />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={History}
          title="No transactions match these filters"
          description="Try widening your date range or selecting All Movement Types."
        />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 sticky top-0 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 text-left font-semibold">Date & Time</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Type</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Product</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Roll ID</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Qty (m)</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Before → After</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Note / Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateTime(tx.createdAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={tx.type} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs text-blue-700 font-medium">
                        {tx.product?.sku || '—'}
                      </div>
                      <div className="text-slate-900 font-medium text-xs sm:text-sm">
                        {tx.product?.name || 'Deleted Product'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-800 whitespace-nowrap">
                      {tx.roll?.rollId || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-slate-900 whitespace-nowrap">
                      {formatMetres(tx.quantity)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs text-slate-600 whitespace-nowrap">
                      <span>{formatMetres(tx.lengthBefore)}</span>{' '}
                      <span className="text-slate-400">→</span>{' '}
                      <span className="font-semibold text-slate-900">
                        {formatMetres(tx.lengthAfter)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs truncate" title={tx.note}>
                      {tx.note || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-200">
            {transactions.map((tx) => (
              <div key={tx._id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={tx.type} />
                  <span className="text-xs text-slate-500">
                    {formatDateTime(tx.createdAt)}
                  </span>
                </div>
                <div>
                  <p className="font-mono text-xs font-semibold text-blue-700">
                    {tx.product?.sku} · Roll {tx.roll?.rollId || '—'}
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {tx.product?.name}
                  </p>
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-600">
                    Qty: <strong className="text-slate-900">{formatMetres(tx.quantity)}</strong>
                  </span>
                  <span className="text-slate-600">
                    {formatMetres(tx.lengthBefore)} →{' '}
                    <strong className="text-slate-900">{formatMetres(tx.lengthAfter)}</strong>
                  </span>
                </div>
                {tx.note && (
                  <p className="text-xs text-slate-500 bg-slate-50 rounded-md px-2.5 py-1.5">
                    {tx.note}
                  </p>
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
    </div>
  );
}
