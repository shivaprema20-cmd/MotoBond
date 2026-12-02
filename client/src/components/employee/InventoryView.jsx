import { Fragment, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  ChevronRight,
  Scissors,
  Plus,
  AlertTriangle,
  Layers,
  Filter,
} from 'lucide-react';
import {
  fetchCategories,
  fetchProductById,
  fetchProducts,
} from '../../api/inventoryApi';
import { extractErrorMessage } from '../../api/client';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate, formatMetres } from '../../utils/format';
import StatusBadge from '../ui/StatusBadge';
import { TableSkeleton } from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';
import EmptyState from '../ui/EmptyState';
import Pagination from '../ui/Pagination';

export default function InventoryView({ basePath = '/employee' }) {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [expandedId, setExpandedId] = useState(null);
  const [rollsByProduct, setRollsByProduct] = useState({});
  const [loadingRollsId, setLoadingRollsId] = useState(null);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchProducts({
        search: debouncedSearch,
        category,
        activeOnly: 'true',
        lowStockOnly: lowStockOnly ? 'true' : 'false',
        page,
        limit: 20,
      });
      setProducts(data.items || []);
      setPagination(
        data.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 }
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, lowStockOnly, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, lowStockOnly]);

  async function toggleExpand(productId) {
    if (expandedId === productId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(productId);
    if (!rollsByProduct[productId]) {
      setLoadingRollsId(productId);
      try {
        const detail = await fetchProductById(productId);
        setRollsByProduct((prev) => ({
          ...prev,
          [productId]: detail.rolls || [],
        }));
      } catch (err) {
        setRollsByProduct((prev) => ({
          ...prev,
          [productId]: { error: extractErrorMessage(err) },
        }));
      } finally {
        setLoadingRollsId(null);
      }
    }
  }

  function handleCutRoll(productId, rollId) {
    navigate(`${basePath}/cut?productId=${productId}&rollId=${rollId}`);
  }

  function renderRollDrawer(product) {
    const rollEntry = rollsByProduct[product._id];
    if (loadingRollsId === product._id) {
      return (
        <div className="p-4 text-xs text-slate-500 animate-pulse">
          Loading roll breakdown for {product.sku}...
        </div>
      );
    }
    if (rollEntry?.error) {
      return (
        <div className="p-4 text-xs text-rose-600">{rollEntry.error}</div>
      );
    }
    const rolls = Array.isArray(rollEntry) ? rollEntry : [];
    if (rolls.length === 0) {
      return (
        <div className="p-4 text-xs text-slate-500">
          No rolls recorded for this product yet.
        </div>
      );
    }

    return (
      <div className="p-4 bg-slate-50/90 border-t border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Roll Inventory ({rolls.length} total rolls)
          </p>
          <span className="text-xs text-slate-500">
            Min stock threshold: {formatMetres(product.minStockLevel)}
          </span>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 text-left font-semibold">Roll ID</th>
                <th className="px-3 py-2 text-left font-semibold">Remaining / Orig</th>
                <th className="px-3 py-2 text-left font-semibold">Vendor</th>
                <th className="px-3 py-2 text-left font-semibold">Received</th>
                <th className="px-3 py-2 text-left font-semibold">PO / Ref</th>
                <th className="px-3 py-2 text-left font-semibold">Status</th>
                <th className="px-3 py-2 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rolls.map((roll) => (
                <tr key={roll._id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-mono font-medium text-slate-900">
                    {roll.rollId}
                  </td>
                  <td className="px-3 py-2.5 text-slate-700">
                    <span className="font-semibold text-slate-900">
                      {formatMetres(roll.remainingLength)}
                    </span>{' '}
                    <span className="text-slate-400">
                      / {formatMetres(roll.originalLength)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">
                    {roll.vendor?.name || '—'}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">
                    {formatDate(roll.receivedAt)}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-500">
                    {roll.purchaseRef || '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={roll.status} />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {roll.status === 'AVAILABLE' ? (
                      <button
                        type="button"
                        onClick={() => handleCutRoll(product._id, roll._id)}
                        className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100 transition focus-ring"
                      >
                        <Scissors className="h-3 w-3" />
                        Cut
                      </button>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Active Tape Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Expand any product to inspect individual rolls, remaining lengths, and vendor sources.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate(`${basePath}/receive`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-xs transition focus-ring"
          >
            <Plus className="h-4 w-4 text-blue-600" />
            Add Stock
          </button>
          <button
            type="button"
            onClick={() => navigate(`${basePath}/cut`)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 shadow-xs transition focus-ring"
          >
            <Scissors className="h-4 w-4" />
            Cut Tape
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <label htmlFor="inventory-search" className="sr-only">
              Search by product name, SKU, or brand
            </label>
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="inventory-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name, SKU (e.g. MB-DS-0001), or brand..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus-ring"
            />
          </div>

          <div className="md:col-span-4 relative">
            <label htmlFor="inventory-category" className="sr-only">
              Filter by category
            </label>
            <Filter className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              id="inventory-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-10 pr-8 py-2 text-sm text-slate-900 focus:bg-white focus:border-blue-500 focus-ring"
            >
              <option value="ALL">All Tape Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              />
              <span className="inline-flex items-center gap-1 font-medium">
                <AlertTriangle className="h-3.5 w-3.5 text-orange-500" />
                Low Stock Only
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProducts} />
      ) : products.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No matching tape products"
          description="Try clearing your search or switching to All Tape Categories."
          action={
            (search || category !== 'ALL' || lowStockOnly) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('ALL');
                  setLowStockOnly(false);
                }}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-ring"
              >
                Reset Filters
              </button>
            )
          }
        />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50/95 sticky top-0 z-10 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-10 px-3 py-3.5" aria-label="Expand row" />
                  <th className="px-4 py-3.5 text-left font-semibold">SKU & Product</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Category</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Specs</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Avail. Rolls</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Total Length</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Stock Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => {
                  const isExpanded = expandedId === product._id;
                  return (
                    <Fragment key={product._id}>
                      <tr
                        onClick={() => toggleExpand(product._id)}
                        className={`cursor-pointer transition ${
                          isExpanded ? 'bg-blue-50/40' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="px-3 py-3.5 text-slate-400">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-label={`Toggle rolls for ${product.name}`}
                            className="p-1 rounded hover:bg-slate-200/60 text-slate-500 focus-ring"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-mono text-xs font-semibold text-blue-700">
                            {product.sku}
                          </div>
                          <div className="font-medium text-slate-900 mt-0.5">
                            {product.name}
                          </div>
                          <div className="text-xs text-slate-500">{product.brand}</div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">
                          {product.category}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {product.widthMm} mm × {product.thickness}
                          <div className="text-slate-400">
                            Std roll: {product.standardRollLength} m
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                          {product.availableRollCount}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                          {formatMetres(product.totalAvailableMetres)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge
                            status={product.isLowStock ? 'LOW_STOCK' : 'IN_STOCK'}
                          />
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan={7} className="p-0">
                            {renderRollDrawer(product)}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden divide-y divide-slate-200">
            {products.map((product) => {
              const isExpanded = expandedId === product._id;
              return (
                <div key={product._id} className="bg-white">
                  <button
                    type="button"
                    onClick={() => toggleExpand(product._id)}
                    aria-expanded={isExpanded}
                    className="w-full text-left p-4 flex items-start justify-between gap-3 hover:bg-slate-50 focus-ring"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-blue-700">
                          {product.sku}
                        </span>
                        <StatusBadge
                          status={product.isLowStock ? 'LOW_STOCK' : 'IN_STOCK'}
                        />
                      </div>
                      <p className="mt-1 font-medium text-slate-900 text-sm">
                        {product.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {product.category} • {product.widthMm} mm × {product.thickness}
                      </p>
                      <div className="mt-2.5 flex items-center gap-4 text-xs">
                        <span className="text-slate-600">
                          Rolls:{' '}
                          <strong className="text-slate-900">
                            {product.availableRollCount}
                          </strong>
                        </span>
                        <span className="text-slate-600">
                          Total:{' '}
                          <strong className="text-slate-900">
                            {formatMetres(product.totalAvailableMetres)}
                          </strong>
                        </span>
                      </div>
                    </div>
                    <div className="text-slate-400 pt-1">
                      {isExpanded ? (
                        <ChevronDown className="h-5 w-5" />
                      ) : (
                        <ChevronRight className="h-5 w-5" />
                      )}
                    </div>
                  </button>
                  {isExpanded && renderRollDrawer(product)}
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
