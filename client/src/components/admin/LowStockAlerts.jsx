import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, PackagePlus } from 'lucide-react';
import { fetchProducts } from '../../api/inventoryApi';
import { extractErrorMessage } from '../../api/client';
import { formatMetres } from '../../utils/format';
import { TableSkeleton } from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';
import EmptyState from '../ui/EmptyState';
import StatusBadge from '../ui/StatusBadge';
import Pagination from '../ui/Pagination';

export default function LowStockAlerts() {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLowStock = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchProducts({
        activeOnly: 'true',
        lowStockOnly: 'true',
        page,
        limit: 25,
      });
      setProducts(data.items || []);
      setPagination(
        data.pagination || { page: 1, limit: 25, total: 0, totalPages: 1 }
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadLowStock();
  }, [loadLowStock]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Low-Stock Alerts
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Products are flagged as Low Stock when total available metres across AVAILABLE rolls fall below their configured minimum stock level (metres).
          </p>
        </div>
        <Link
          to="/admin/receive"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition focus-ring"
        >
          <PackagePlus className="h-4 w-4" />
          Replenish Stock
        </Link>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadLowStock} />
      ) : products.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="All active products meet minimum stock thresholds"
          description="No SKUs are currently below their minimum available metre requirement."
        />
      ) : (
        <div className="rounded-xl border border-orange-200 bg-white shadow-xs overflow-hidden">
          <div className="bg-orange-50/70 px-5 py-3 border-b border-orange-200 flex items-center gap-2 text-xs font-semibold text-orange-900">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            {pagination.total} Active Product(s) Requiring Replenishment
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 text-left font-semibold">SKU & Product</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Category</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Avail. Rolls</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Available (m)</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Min Level (m)</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Shortfall</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => {
                  const deficit = Math.max(
                    0,
                    Number((p.minStockLevel - p.totalAvailableMetres).toFixed(2))
                  );
                  return (
                    <tr key={p._id} className="hover:bg-orange-50/30">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-blue-700">
                            {p.sku}
                          </span>
                          <StatusBadge status="LOW_STOCK" />
                        </div>
                        <p className="font-medium text-slate-900 mt-0.5">{p.name}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{p.category}</td>
                      <td className="px-4 py-3.5 text-right font-medium">
                        {p.availableRollCount}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-orange-700">
                        {formatMetres(p.totalAvailableMetres)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-600">
                        {formatMetres(p.minStockLevel)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-rose-700">
                        -{formatMetres(deficit)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          to="/admin/receive"
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                        >
                          Receive
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-200">
            {products.map((p) => {
              const deficit = Math.max(
                0,
                Number((p.minStockLevel - p.totalAvailableMetres).toFixed(2))
              );
              return (
                <div key={p._id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      {p.sku}
                    </span>
                    <StatusBadge status="LOW_STOCK" />
                  </div>
                  <p className="font-medium text-slate-900 text-sm">{p.name}</p>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>
                      Avail: <strong className="text-orange-700">{formatMetres(p.totalAvailableMetres)}</strong>
                    </span>
                    <span>
                      Min: <strong>{formatMetres(p.minStockLevel)}</strong>
                    </span>
                    <span className="text-rose-700 font-semibold">
                      -{formatMetres(deficit)}
                    </span>
                  </div>
                </div>
              );
            })}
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
