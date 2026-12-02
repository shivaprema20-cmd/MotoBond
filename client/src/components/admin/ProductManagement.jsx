import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  PowerOff,
  RotateCcw,
  X,
  Package,
} from 'lucide-react';
import {
  createProduct,
  deactivateProduct,
  fetchCategories,
  fetchProducts,
  updateProduct,
} from '../../api/inventoryApi';
import { extractErrorMessage } from '../../api/client';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCurrency, formatMetres } from '../../utils/format';
import { useToast } from '../ui/ToastProvider';
import StatusBadge from '../ui/StatusBadge';
import { TableSkeleton } from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';
import EmptyState from '../ui/EmptyState';
import Pagination from '../ui/Pagination';

const INITIAL_FORM = {
  name: '',
  sku: '',
  category: 'Double-Sided Foam',
  widthMm: '',
  thickness: '',
  brand: 'Motobond Pro',
  standardRollLength: '50',
  purchasePrice: '',
  sellingPrice: '',
  minStockLevel: '150',
};

export default function ProductManagement() {
  const { showToast } = useToast();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    fetchCategories().then(setCategories).catch(() => {});
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchProducts({
        search: debouncedSearch,
        category,
        activeOnly: statusFilter,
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
  }, [debouncedSearch, category, statusFilter, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, statusFilter]);

  function openCreate() {
    setEditingProduct(null);
    setForm({
      ...INITIAL_FORM,
      category: categories[0] || 'Double-Sided Foam',
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(product) {
    setEditingProduct(product);
    setForm({
      name: product.name,
      sku: product.sku,
      category: product.category,
      widthMm: String(product.widthMm),
      thickness: product.thickness,
      brand: product.brand,
      standardRollLength: String(product.standardRollLength),
      purchasePrice: String(product.purchasePrice),
      sellingPrice: String(product.sellingPrice),
      minStockLevel: String(product.minStockLevel),
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function validate() {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Product name is required.';
    if (form.sku.trim().length < 2) errs.sku = 'Unique SKU is required.';
    if (!(Number(form.widthMm) > 0)) errs.widthMm = 'Width (mm) must be > 0.';
    if (!form.thickness.trim()) errs.thickness = 'Thickness is required.';
    if (!form.brand.trim()) errs.brand = 'Brand is required.';
    if (!(Number(form.standardRollLength) > 0))
      errs.standardRollLength = 'Standard length must be > 0.';
    if (form.purchasePrice === '' || Number(form.purchasePrice) < 0)
      errs.purchasePrice = 'Purchase price must be >= 0.';
    if (form.sellingPrice === '' || Number(form.sellingPrice) < 0)
      errs.sellingPrice = 'Selling price must be >= 0.';
    if (form.minStockLevel === '' || Number(form.minStockLevel) < 0)
      errs.minStockLevel = 'Minimum stock level must be >= 0.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim().toUpperCase(),
        category: form.category,
        widthMm: Number(form.widthMm),
        thickness: form.thickness.trim(),
        brand: form.brand.trim(),
        standardRollLength: Number(form.standardRollLength),
        purchasePrice: Number(form.purchasePrice),
        sellingPrice: Number(form.sellingPrice),
        minStockLevel: Number(form.minStockLevel),
      };

      if (editingProduct) {
        const res = await updateProduct(editingProduct._id, payload);
        showToast({ type: 'success', title: 'Product Updated', message: res.message });
      } else {
        const res = await createProduct(payload);
        showToast({ type: 'success', title: 'Product Created', message: res.message });
      }
      setModalOpen(false);
      loadProducts();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Save Failed',
        message: extractErrorMessage(err),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(product) {
    try {
      if (product.isActive) {
        await deactivateProduct(product._id);
        showToast({
          type: 'success',
          title: 'Product Deactivated',
          message: `${product.sku} is now hidden from stock/cut dropdowns while retaining history.`,
        });
      } else {
        await updateProduct(product._id, { isActive: true });
        showToast({
          type: 'success',
          title: 'Product Reactivated',
          message: `${product.sku} is active again.`,
        });
      }
      loadProducts();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action Failed',
        message: extractErrorMessage(err),
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Product Catalog Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, or soft-deactivate automotive tape SKUs and configure minimum metre thresholds.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs transition focus-ring"
        >
          <Plus className="h-4 w-4" />
          New Tape Product
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, name, brand..."
            aria-label="Search products"
            className="w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-10 pr-3 py-2 text-sm focus:bg-white focus-ring"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm focus:bg-white focus-ring"
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by product status"
          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm focus:bg-white focus-ring"
        >
          <option value="all">All Statuses (Active & Inactive)</option>
          <option value="true">Active Only</option>
          <option value="inactive">Deactivated Only</option>
        </select>
      </div>

      {/* Table / Cards */}
      {loading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProducts} />
      ) : products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products found"
          description="Create a new tape SKU or adjust your search filters."
        />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 text-left font-semibold">SKU & Product</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Category</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Specs</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Buy / Sell (m)</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Avail. / Min</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Status</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs font-semibold text-blue-700">
                        {p.sku}
                      </span>
                      <p className="font-medium text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500">{p.brand}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{p.category}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {p.widthMm} mm × {p.thickness}
                      <div className="text-slate-400">Std: {p.standardRollLength} m</div>
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs">
                      <div className="text-slate-600">{formatCurrency(p.purchasePrice)}</div>
                      <div className="font-semibold text-slate-900">
                        {formatCurrency(p.sellingPrice)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs">
                      <div className="font-semibold text-slate-900">
                        {formatMetres(p.totalAvailableMetres)}
                      </div>
                      <div className="text-slate-500">
                        Min: {formatMetres(p.minStockLevel)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1 items-start">
                        <StatusBadge status={p.isActive ? 'ACTIVE' : 'INACTIVE'} />
                        {p.isLowStock && <StatusBadge status="LOW_STOCK" />}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-ring inline-flex items-center gap-1"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(p)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium focus-ring inline-flex items-center gap-1 ${
                            p.isActive
                              ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {p.isActive ? (
                            <>
                              <PowerOff className="h-3.5 w-3.5" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <RotateCcw className="h-3.5 w-3.5" />
                              Reactivate
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-200">
            {products.map((p) => (
              <div key={p._id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      {p.sku}
                    </span>
                    <p className="font-medium text-slate-900 text-sm">{p.name}</p>
                    <p className="text-xs text-slate-500">
                      {p.category} · {p.widthMm} mm × {p.thickness}
                    </p>
                  </div>
                  <StatusBadge status={p.isActive ? 'ACTIVE' : 'INACTIVE'} />
                </div>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>
                    Avail: <strong className="text-slate-900">{formatMetres(p.totalAvailableMetres)}</strong>
                  </span>
                  <span>
                    Min: <strong>{formatMetres(p.minStockLevel)}</strong>
                  </span>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="flex-1 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(p)}
                    className="flex-1 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700"
                  >
                    {p.isActive ? 'Deactivate' : 'Reactivate'}
                  </button>
                </div>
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 id="product-modal-title" className="text-lg font-bold text-slate-900">
                {editingProduct ? `Edit ${editingProduct.sku}` : 'Add New Tape Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 focus-ring"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                  />
                  {formErrors.name && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Unique SKU *
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, sku: e.target.value.toUpperCase() }))
                    }
                    placeholder="MB-DS-0209"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus-ring"
                  />
                  {formErrors.sku && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.sku}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Brand / Manufacturer *
                  </label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                  />
                  {formErrors.brand && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.brand}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Width (mm) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={form.widthMm}
                    onChange={(e) => setForm((f) => ({ ...f, widthMm: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                  />
                  {formErrors.widthMm && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.widthMm}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Thickness (mm / micron) *
                  </label>
                  <input
                    type="text"
                    value={form.thickness}
                    onChange={(e) => setForm((f) => ({ ...f, thickness: e.target.value }))}
                    placeholder="e.g. 0.8 mm or 120 micron"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                  />
                  {formErrors.thickness && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.thickness}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Standard Roll Length (m) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.standardRollLength}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, standardRollLength: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                  />
                  {formErrors.standardRollLength && (
                    <p className="text-xs text-rose-600 mt-1">
                      {formErrors.standardRollLength}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Min Stock Threshold (m) *
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={form.minStockLevel}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, minStockLevel: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                  />
                  {formErrors.minStockLevel && (
                    <p className="text-xs text-rose-600 mt-1">
                      {formErrors.minStockLevel}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Purchase Price / m (INR) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.purchasePrice}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, purchasePrice: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                  />
                  {formErrors.purchasePrice && (
                    <p className="text-xs text-rose-600 mt-1">
                      {formErrors.purchasePrice}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Selling Price / m (INR) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.sellingPrice}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, sellingPrice: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                  />
                  {formErrors.sellingPrice && (
                    <p className="text-xs text-rose-600 mt-1">
                      {formErrors.sellingPrice}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-ring"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 focus-ring"
                >
                  {saving
                    ? 'Saving...'
                    : editingProduct
                    ? 'Save Changes'
                    : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
