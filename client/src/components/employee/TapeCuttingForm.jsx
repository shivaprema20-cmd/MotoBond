import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Scissors, CheckCircle2, AlertCircle, Search, ArrowRight } from 'lucide-react';
import { cutStock, fetchProducts, fetchRolls } from '../../api/inventoryApi';
import { extractErrorMessage } from '../../api/client';
import { formatDate, formatMetres } from '../../utils/format';
import { useToast } from '../ui/ToastProvider';
import ErrorState from '../ui/ErrorState';

export default function TapeCuttingForm({ basePath = '/employee' }) {
  const [searchParams] = useSearchParams();
  const initialProductId = searchParams.get('productId') || '';
  const initialRollId = searchParams.get('rollId') || '';
  const { showToast } = useToast();

  const [products, setProducts] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState(initialProductId);

  const [rolls, setRolls] = useState([]);
  const [selectedRollId, setSelectedRollId] = useState(initialRollId);
  const [cutLength, setCutLength] = useState('');
  const [note, setNote] = useState('');

  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingRolls, setLoadingRolls] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastCutResult, setLastCutResult] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    setLoadError('');
    try {
      const data = await fetchProducts({ activeOnly: 'true', limit: 300 });
      setProducts(data.items || []);
    } catch (err) {
      setLoadError(extractErrorMessage(err));
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const loadAvailableRolls = useCallback(async (productId, preserveRollId = '') => {
    if (!productId) {
      setRolls([]);
      setSelectedRollId('');
      return;
    }
    setLoadingRolls(true);
    try {
      const data = await fetchRolls({
        productId,
        status: 'AVAILABLE',
        limit: 200,
      });
      const list = data.items || [];
      setRolls(list);
      if (preserveRollId && list.some((r) => r._id === preserveRollId)) {
        setSelectedRollId(preserveRollId);
      } else {
        setSelectedRollId(list[0]?._id || '');
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Failed to load rolls',
        message: extractErrorMessage(err),
      });
    } finally {
      setLoadingRolls(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (selectedProductId) {
      loadAvailableRolls(selectedProductId, initialRollId);
    } else {
      setRolls([]);
      setSelectedRollId('');
    }
  }, [selectedProductId, initialRollId, loadAvailableRolls]);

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

  const selectedRoll = useMemo(
    () => rolls.find((r) => r._id === selectedRollId) || null,
    [rolls, selectedRollId]
  );

  const parsedCut = Number(cutLength);
  const hasCutInput = cutLength.trim() !== '';

  let validationError = '';
  if (selectedRoll && hasCutInput) {
    if (Number.isNaN(parsedCut) || parsedCut <= 0) {
      validationError = 'Cut length must be greater than 0 metres.';
    } else if (parsedCut > selectedRoll.remainingLength) {
      validationError = `Cannot cut ${parsedCut} m — only ${selectedRoll.remainingLength} m available on roll ${selectedRoll.rollId}.`;
    }
  }

  const liveRemaining =
    selectedRoll && hasCutInput && !validationError
      ? Number((selectedRoll.remainingLength - parsedCut).toFixed(2))
      : selectedRoll?.remainingLength ?? 0;

  const willBeConsumed =
    selectedRoll && hasCutInput && !validationError && liveRemaining === 0;

  const canSubmit =
    Boolean(selectedRoll) &&
    hasCutInput &&
    !validationError &&
    !submitting;

  async function handleCutSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    try {
      const res = await cutStock({
        rollId: selectedRoll._id,
        cutLength: parsedCut,
        note: note.trim(),
      });

      setLastCutResult(res.data);
      showToast({
        type: 'success',
        title: 'Tape Cut Recorded',
        message: res.message,
      });

      setCutLength('');
      setNote('');

      // Refresh available rolls immediately; keep same roll selected if still AVAILABLE
      const nextRoll = res.data.roll;
      await loadAvailableRolls(
        selectedProductId,
        nextRoll.status === 'AVAILABLE' ? nextRoll._id : ''
      );
      loadProducts();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Cut Blocked',
        message: extractErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return <ErrorState message={loadError} onRetry={loadProducts} />;
  }

  const pctBefore = selectedRoll
    ? Math.min(100, (selectedRoll.remainingLength / selectedRoll.originalLength) * 100)
    : 0;
  const pctAfter = selectedRoll
    ? Math.max(0, Math.min(100, (liveRemaining / selectedRoll.originalLength) * 100))
    : 0;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Tape Cutting & Slitting Dispatch
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Deduct exact cut lengths from individual rolls. Rolls reaching 0 m automatically transition to Consumed.
        </p>
      </div>

      <form
        onSubmit={handleCutSubmit}
        noValidate
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6"
      >
        {/* Step 1: Select Product */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <label
              htmlFor="cut-product"
              className="block text-sm font-semibold text-slate-900"
            >
              1. Select Active Product <span className="text-rose-500">*</span>
            </label>
            <div className="relative sm:w-64">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search SKU or name..."
                aria-label="Filter active products"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:bg-white focus-ring"
              />
            </div>
          </div>

          <select
            id="cut-product"
            disabled={loadingProducts}
            value={selectedProductId}
            onChange={(e) => {
              setSelectedProductId(e.target.value);
              setCutLength('');
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus-ring"
          >
            <option value="">
              {loadingProducts
                ? 'Loading products...'
                : `-- Select a product (${filteredProducts.length} active) --`}
            </option>
            {filteredProducts.map((p) => (
              <option key={p._id} value={p._id}>
                {p.sku} — {p.name} ({p.availableRollCount} rolls · {formatMetres(p.totalAvailableMetres)})
              </option>
            ))}
          </select>
        </div>

        {/* Step 2: Select Available Roll */}
        <div className="space-y-2">
          <label
            htmlFor="cut-roll"
            className="block text-sm font-semibold text-slate-900"
          >
            2. Select Available Roll <span className="text-rose-500">*</span>
          </label>

          {!selectedProductId ? (
            <p className="text-xs text-slate-500 rounded-lg border border-dashed border-slate-200 p-4">
              Select a product above to view its available rolls.
            </p>
          ) : loadingRolls ? (
            <div className="h-11 rounded-lg bg-slate-100 animate-pulse" />
          ) : rolls.length === 0 ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-center justify-between gap-3">
              <span>No AVAILABLE rolls left for this product.</span>
              <Link
                to={`${basePath}/receive`}
                className="font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                + Add Stock
              </Link>
            </div>
          ) : (
            <select
              id="cut-roll"
              value={selectedRollId}
              onChange={(e) => {
                setSelectedRollId(e.target.value);
                setCutLength('');
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-blue-500 focus-ring"
            >
              {rolls.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.rollId} — Remaining: {r.remainingLength} m (of {r.originalLength} m) · {r.vendor?.name || 'Vendor'} · Rec: {formatDate(r.receivedAt)}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Live Roll Gauge + Cut Length Input */}
        {selectedRoll && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <span className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                  Selected Roll
                </span>
                <p className="font-mono text-lg font-bold text-slate-900">
                  {selectedRoll.rollId}
                </p>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">Current Available</span>
                  <span className="font-semibold text-slate-900">
                    {formatMetres(selectedRoll.remainingLength)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">After Cut</span>
                  <span
                    className={`font-bold ${
                      validationError
                        ? 'text-rose-600'
                        : willBeConsumed
                        ? 'text-amber-600'
                        : 'text-emerald-700'
                    }`}
                  >
                    {validationError ? 'Invalid' : formatMetres(liveRemaining)}
                    {willBeConsumed && ' (CONSUMED)'}
                  </span>
                </div>
              </div>
            </div>

            {/* Visual Length Bar */}
            <div>
              <div className="h-3 w-full rounded-full bg-slate-200 overflow-hidden relative">
                <div
                  className="h-full bg-blue-200 absolute left-0 top-0 transition-all"
                  style={{ width: `${pctBefore}%` }}
                />
                <div
                  className={`h-full absolute left-0 top-0 transition-all ${
                    validationError ? 'bg-rose-500' : 'bg-blue-600'
                  }`}
                  style={{ width: `${validationError ? pctBefore : pctAfter}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
                <span>0 m</span>
                <span>Original: {formatMetres(selectedRoll.originalLength)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="cut-length"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  3. Cut Length (m) <span className="text-rose-500">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id="cut-length"
                    type="number"
                    min="0.01"
                    max={selectedRoll.remainingLength}
                    step="0.01"
                    value={cutLength}
                    onChange={(e) => setCutLength(e.target.value)}
                    placeholder={`Max ${selectedRoll.remainingLength} m`}
                    className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus-ring ${
                      validationError
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setCutLength(String(selectedRoll.remainingLength))}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap focus-ring"
                  >
                    Use Full
                  </button>
                </div>
                {validationError && (
                  <p className="mt-1.5 text-xs text-rose-600 flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {validationError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="cut-note"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Job Reference / Operator Note (optional)
                </label>
                <input
                  id="cut-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Line 3 Door Moulding / Operator: R. Kumar"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus-ring"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed transition focus-ring"
          >
            <Scissors className="h-4 w-4" />
            {submitting ? 'Processing Cut...' : 'Confirm Tape Cut'}
          </button>
        </div>
      </form>

      {/* Last Cut Confirmation */}
      {lastCutResult && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
            <div className="text-sm">
              <p className="font-semibold text-slate-900">
                Cut {formatMetres(lastCutResult.transaction.quantity)} from{' '}
                <span className="font-mono">{lastCutResult.roll.rollId}</span>
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Before: {formatMetres(lastCutResult.transaction.lengthBefore)} → After:{' '}
                {formatMetres(lastCutResult.transaction.lengthAfter)} · Status:{' '}
                <strong>{lastCutResult.roll.status}</strong>
              </p>
            </div>
          </div>
          <Link
            to={`${basePath}/history`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
          >
            View Stock History <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
