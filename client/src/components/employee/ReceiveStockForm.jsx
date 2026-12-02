import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PackagePlus, CheckCircle2, ArrowRight, Search } from 'lucide-react';
import {
  fetchProducts,
  fetchVendors,
  receiveStock,
} from '../../api/inventoryApi';
import { extractErrorMessage } from '../../api/client';
import { formatCurrency, formatMetres } from '../../utils/format';
import { useToast } from '../ui/ToastProvider';
import ErrorState from '../ui/ErrorState';

export default function ReceiveStockForm({ basePath = '/employee' }) {
  const { showToast } = useToast();

  const [products, setProducts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [productSearch, setProductSearch] = useState('');
  const [form, setForm] = useState({
    productId: '',
    vendorId: '',
    rollCount: '1',
    lengthPerRoll: '',
    unitCostPerMetre: '',
    receivedAt: new Date().toISOString().slice(0, 10),
    purchaseRef: '',
    note: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [receiptResult, setReceiptResult] = useState(null);

  async function loadMasterData() {
    setLoadingOptions(true);
    setLoadError('');
    try {
      const [prodData, vendorData] = await Promise.all([
        fetchProducts({ activeOnly: 'true', limit: 300 }),
        fetchVendors({ activeOnly: 'true', limit: 200 }),
      ]);
      setProducts(prodData.items || []);
      setVendors(vendorData.items || []);
    } catch (err) {
      setLoadError(extractErrorMessage(err));
    } finally {
      setLoadingOptions(false);
    }
  }

  useEffect(() => {
    loadMasterData();
  }, []);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const selectedProduct = useMemo(
    () => products.find((p) => p._id === form.productId) || null,
    [products, form.productId]
  );

  function handleProductSelect(productId) {
    const prod = products.find((p) => p._id === productId);
    setForm((prev) => ({
      ...prev,
      productId,
      lengthPerRoll: prod ? String(prod.standardRollLength) : prev.lengthPerRoll,
      unitCostPerMetre: prod ? String(prod.purchasePrice) : prev.unitCostPerMetre,
    }));
    setFieldErrors((prev) => ({ ...prev, productId: '' }));
  }

  function validateForm() {
    const errors = {};
    if (!form.productId) errors.productId = 'Please select a tape product.';
    if (!form.vendorId) errors.vendorId = 'Please select a supplier/vendor.';

    const rollCountNum = Number(form.rollCount);
    if (!Number.isInteger(rollCountNum) || rollCountNum < 1 || rollCountNum > 500) {
      errors.rollCount = 'Enter a whole number between 1 and 500 rolls.';
    }

    const lengthNum = Number(form.lengthPerRoll);
    if (!(lengthNum > 0)) {
      errors.lengthPerRoll = 'Length per roll must be greater than 0 metres.';
    }

    const costNum = Number(form.unitCostPerMetre);
    if (form.unitCostPerMetre === '' || Number.isNaN(costNum) || costNum < 0) {
      errors.unitCostPerMetre = 'Unit cost per metre must be 0 or greater.';
    }

    if (!form.receivedAt) {
      errors.receivedAt = 'Purchase/receipt date is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const res = await receiveStock({
        productId: form.productId,
        vendorId: form.vendorId,
        rollCount: Number(form.rollCount),
        lengthPerRoll: Number(form.lengthPerRoll),
        unitCostPerMetre: Number(form.unitCostPerMetre),
        receivedAt: form.receivedAt,
        purchaseRef: form.purchaseRef.trim(),
        note: form.note.trim(),
      });

      setReceiptResult(res.data);
      showToast({
        type: 'success',
        title: 'Stock Received',
        message: res.message,
      });

      setForm((prev) => ({
        ...prev,
        rollCount: '1',
        purchaseRef: '',
        note: '',
      }));
    } catch (err) {
      const msg = extractErrorMessage(err);
      showToast({
        type: 'error',
        title: 'Receipt Failed',
        message: msg,
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return <ErrorState message={loadError} onRetry={loadMasterData} />;
  }

  const totalMetresPreview =
    Math.max(0, Number(form.rollCount || 0)) *
    Math.max(0, Number(form.lengthPerRoll || 0));
  const totalValuePreview =
    totalMetresPreview * Math.max(0, Number(form.unitCostPerMetre || 0));

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Add New Stock (Inward Receipt)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Log incoming tape rolls from approved vendors. Each roll receives a unique sequential Roll ID immediately.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6"
      >
        {/* Product Selection */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <label
              htmlFor="receive-product"
              className="block text-sm font-semibold text-slate-900"
            >
              1. Select Product <span className="text-rose-500">*</span>
            </label>
            <div className="relative sm:w-64">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Filter product list..."
                aria-label="Filter product dropdown"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:bg-white focus-ring"
              />
            </div>
          </div>

          <select
            id="receive-product"
            disabled={loadingOptions}
            value={form.productId}
            onChange={(e) => handleProductSelect(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus-ring disabled:bg-slate-100"
          >
            <option value="">
              {loadingOptions
                ? 'Loading active Motobond products...'
                : `-- Choose from ${filteredProducts.length} active products --`}
            </option>
            {filteredProducts.map((p) => (
              <option key={p._id} value={p._id}>
                {p.sku} — {p.name} ({p.widthMm}mm, {p.thickness}, Std {p.standardRollLength}m)
              </option>
            ))}
          </select>
          {fieldErrors.productId && (
            <p className="text-xs text-rose-600">{fieldErrors.productId}</p>
          )}

          {selectedProduct && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600 flex flex-wrap gap-x-6 gap-y-1">
              <span>
                Category: <strong className="text-slate-900">{selectedProduct.category}</strong>
              </span>
              <span>
                Width × Thickness:{' '}
                <strong className="text-slate-900">
                  {selectedProduct.widthMm} mm × {selectedProduct.thickness}
                </strong>
              </span>
              <span>
                Current Available:{' '}
                <strong className="text-slate-900">
                  {selectedProduct.availableRollCount} rolls (
                  {formatMetres(selectedProduct.totalAvailableMetres)})
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Vendor & Date */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="receive-vendor"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              2. Supplier / Vendor <span className="text-rose-500">*</span>
            </label>
            <select
              id="receive-vendor"
              disabled={loadingOptions}
              value={form.vendorId}
              onChange={(e) => {
                setForm((p) => ({ ...p, vendorId: e.target.value }));
                setFieldErrors((p) => ({ ...p, vendorId: '' }));
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus-ring"
            >
              <option value="">-- Select Vendor --</option>
              {vendors.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.name} ({v.contactPerson})
                </option>
              ))}
            </select>
            {fieldErrors.vendorId && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.vendorId}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="receive-date"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Purchase / Receipt Date <span className="text-rose-500">*</span>
            </label>
            <input
              id="receive-date"
              type="date"
              value={form.receivedAt}
              onChange={(e) => {
                setForm((p) => ({ ...p, receivedAt: e.target.value }));
                setFieldErrors((p) => ({ ...p, receivedAt: '' }));
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus-ring"
            />
            {fieldErrors.receivedAt && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.receivedAt}</p>
            )}
          </div>
        </div>

        {/* Quantities & Cost */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label
              htmlFor="receive-count"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Number of Rolls <span className="text-rose-500">*</span>
            </label>
            <input
              id="receive-count"
              type="number"
              min="1"
              max="500"
              step="1"
              value={form.rollCount}
              onChange={(e) => {
                setForm((p) => ({ ...p, rollCount: e.target.value }));
                setFieldErrors((p) => ({ ...p, rollCount: '' }));
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus-ring"
            />
            {fieldErrors.rollCount && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.rollCount}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="receive-length"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Length per Roll (m) <span className="text-rose-500">*</span>
            </label>
            <input
              id="receive-length"
              type="number"
              min="0.1"
              step="0.1"
              value={form.lengthPerRoll}
              onChange={(e) => {
                setForm((p) => ({ ...p, lengthPerRoll: e.target.value }));
                setFieldErrors((p) => ({ ...p, lengthPerRoll: '' }));
              }}
              placeholder="e.g. 50"
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus-ring"
            />
            {fieldErrors.lengthPerRoll && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.lengthPerRoll}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="receive-cost"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Unit Cost / Metre (INR) <span className="text-rose-500">*</span>
            </label>
            <input
              id="receive-cost"
              type="number"
              min="0"
              step="0.01"
              value={form.unitCostPerMetre}
              onChange={(e) => {
                setForm((p) => ({ ...p, unitCostPerMetre: e.target.value }));
                setFieldErrors((p) => ({ ...p, unitCostPerMetre: '' }));
              }}
              placeholder="e.g. 24.50"
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus-ring"
            />
            {fieldErrors.unitCostPerMetre && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.unitCostPerMetre}
              </p>
            )}
          </div>
        </div>

        {/* Invoice / PO and Note */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="receive-po"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Invoice / PO Number
            </label>
            <input
              id="receive-po"
              type="text"
              value={form.purchaseRef}
              onChange={(e) =>
                setForm((p) => ({ ...p, purchaseRef: e.target.value }))
              }
              placeholder="e.g. PO-MB-202644 / INV-882"
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus-ring"
            />
          </div>

          <div>
            <label
              htmlFor="receive-note"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Receiving Note (optional)
            </label>
            <input
              id="receive-note"
              type="text"
              value={form.note}
              onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
              placeholder="Batch QC passed, dock #2"
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus-ring"
            />
          </div>
        </div>

        {/* Preview Summary + Submit */}
        <div className="rounded-xl bg-slate-900 text-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-wrap gap-6 text-sm">
            <div>
              <span className="text-slate-400 text-xs block">Total Length Added</span>
              <span className="font-semibold text-base">
                {formatMetres(totalMetresPreview)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 text-xs block">Batch Valuation</span>
              <span className="font-semibold text-base">
                {formatCurrency(totalValuePreview)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || loadingOptions}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition focus-ring"
          >
            <PackagePlus className="h-4 w-4" />
            {submitting ? 'Generating Rolls...' : 'Confirm & Generate Rolls'}
          </button>
        </div>
      </form>

      {/* Receipt Confirmation Card */}
      {receiptResult && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {receiptResult.rollsCreated} Roll(s) Added to Inventory
                </h2>
                <p className="text-xs text-slate-600">
                  {receiptResult.product.sku} — {receiptResult.product.name} • Total{' '}
                  {formatMetres(receiptResult.totalLengthAdded)} from{' '}
                  {receiptResult.vendor.name}
                </p>
              </div>
            </div>
            <Link
              to={basePath}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
            >
              View Inventory <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {receiptResult.rolls.map((roll) => (
              <span
                key={roll._id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-mono text-xs font-medium text-slate-900"
              >
                {roll.rollId}
                <span className="text-emerald-700 font-sans">
                  ({formatMetres(roll.remainingLength)})
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
