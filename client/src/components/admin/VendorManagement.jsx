import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Eye,
  X,
  Building2,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import {
  createVendor,
  fetchVendorById,
  fetchVendors,
  updateVendor,
} from '../../api/inventoryApi';
import { extractErrorMessage } from '../../api/client';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCurrency, formatDate, formatMetres } from '../../utils/format';
import { useToast } from '../ui/ToastProvider';
import StatusBadge from '../ui/StatusBadge';
import { TableSkeleton } from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';
import EmptyState from '../ui/EmptyState';

const INITIAL_VENDOR = {
  name: '',
  contactPerson: '',
  phone: '',
  email: '',
  address: '',
};

export default function VendorManagement() {
  const { showToast } = useToast();

  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [form, setForm] = useState(INITIAL_VENDOR);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [detailModal, setDetailModal] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const loadVendors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchVendors({
        search: debouncedSearch,
        activeOnly: 'all',
        limit: 200,
      });
      setVendors(data.items || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  function openCreate() {
    setEditingVendor(null);
    setForm(INITIAL_VENDOR);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(vendor) {
    setEditingVendor(vendor);
    setForm({
      name: vendor.name,
      contactPerson: vendor.contactPerson,
      phone: vendor.phone,
      email: vendor.email,
      address: vendor.address,
    });
    setFormErrors({});
    setModalOpen(true);
  }

  async function openHistory(vendor) {
    setDetailModal({ vendor, productsSupplied: [], purchaseHistory: [] });
    setLoadingDetail(true);
    try {
      const detail = await fetchVendorById(vendor._id);
      setDetailModal(detail);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Failed to load vendor history',
        message: extractErrorMessage(err),
      });
    } finally {
      setLoadingDetail(false);
    }
  }

  function validate() {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Vendor name is required.';
    if (form.contactPerson.trim().length < 2)
      errs.contactPerson = 'Contact person is required.';
    if (form.phone.trim().length < 5) errs.phone = 'Valid phone number is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      errs.email = 'Valid email address is required.';
    if (form.address.trim().length < 3) errs.address = 'Address is required.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (editingVendor) {
        const res = await updateVendor(editingVendor._id, form);
        showToast({ type: 'success', title: 'Vendor Updated', message: res.message });
      } else {
        const res = await createVendor(form);
        showToast({ type: 'success', title: 'Vendor Created', message: res.message });
      }
      setModalOpen(false);
      loadVendors();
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Vendor & Supplier Directory
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage multi-source tape suppliers, contact details, products supplied, and purchase history.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs transition focus-ring"
        >
          <Plus className="h-4 w-4" />
          Add Vendor
        </button>
      </div>

      {/* Search */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendor name, contact person, email..."
            aria-label="Search vendors"
            className="w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-10 pr-3 py-2 text-sm focus:bg-white focus-ring"
          />
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadVendors} />
      ) : vendors.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No vendors found"
          description="Add a supplier or clear your search filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vendors.map((vendor) => (
            <div
              key={vendor._id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {vendor.name}
                    </h2>
                    <p className="text-xs font-medium text-slate-600">
                      Contact: {vendor.contactPerson}
                    </p>
                  </div>
                  <StatusBadge status={vendor.isActive ? 'ACTIVE' : 'INACTIVE'} />
                </div>

                <div className="space-y-1 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {vendor.phone}
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    {vendor.email}
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <span>{vendor.address}</span>
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block">Rolls</span>
                    <strong className="text-slate-900">{vendor.totalRollsSupplied}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Metres</span>
                    <strong className="text-slate-900">
                      {formatMetres(vendor.totalMetresSupplied)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Spend</span>
                    <strong className="text-slate-900">
                      {formatCurrency(vendor.totalPurchaseValue)}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(vendor)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-ring"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => openHistory(vendor)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 focus-ring"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Supply History
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {editingVendor ? 'Edit Vendor' : 'Add New Vendor'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Company / Vendor Name *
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Contact Person *
                  </label>
                  <input
                    type="text"
                    value={form.contactPerson}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, contactPerson: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                  />
                  {formErrors.contactPerson && (
                    <p className="text-xs text-rose-600 mt-1">
                      {formErrors.contactPerson}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone *
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                  />
                  {formErrors.phone && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.phone}</p>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                />
                {formErrors.email && (
                  <p className="text-xs text-rose-600 mt-1">{formErrors.email}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Address *
                </label>
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring"
                />
                {formErrors.address && (
                  <p className="text-xs text-rose-600 mt-1">{formErrors.address}</p>
                )}
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Vendor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vendor Supply & Purchase History Modal */}
      {detailModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto"
        >
          <div className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {detailModal.vendor.name}
                </h2>
                <p className="text-xs text-slate-500">
                  Products supplied & vendor-wise purchase receipts
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {loadingDetail ? (
                <TableSkeleton rows={4} cols={4} />
              ) : (
                <>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 mb-3">
                      Products Purchased from Vendor ({detailModal.productsSupplied.length})
                    </h3>
                    {detailModal.productsSupplied.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No products supplied by this vendor yet.
                      </p>
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="min-w-full divide-y divide-slate-200 text-xs">
                          <thead className="bg-slate-50 text-slate-600">
                            <tr>
                              <th className="px-3 py-2 text-left font-semibold">SKU & Product</th>
                              <th className="px-3 py-2 text-left font-semibold">Category</th>
                              <th className="px-3 py-2 text-right font-semibold">Rolls</th>
                              <th className="px-3 py-2 text-right font-semibold">Supplied</th>
                              <th className="px-3 py-2 text-right font-semibold">Total Spend</th>
                              <th className="px-3 py-2 text-right font-semibold">Last Supply</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {detailModal.productsSupplied.map((item) => (
                              <tr key={item.productId}>
                                <td className="px-3 py-2">
                                  <span className="font-mono font-semibold text-blue-700">
                                    {item.sku}
                                  </span>{' '}
                                  — {item.name}
                                </td>
                                <td className="px-3 py-2 text-slate-600">{item.category}</td>
                                <td className="px-3 py-2 text-right font-medium">
                                  {item.rollsSupplied}
                                </td>
                                <td className="px-3 py-2 text-right font-medium">
                                  {formatMetres(item.totalMetres)}
                                </td>
                                <td className="px-3 py-2 text-right font-semibold">
                                  {formatCurrency(item.totalSpend)}
                                </td>
                                <td className="px-3 py-2 text-right text-slate-500">
                                  {formatDate(item.lastSuppliedAt)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 mb-3">
                      Recent Purchase Receipts ({detailModal.purchaseHistory.length})
                    </h3>
                    {detailModal.purchaseHistory.length === 0 ? (
                      <p className="text-xs text-slate-500">No purchase receipts recorded.</p>
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="min-w-full divide-y divide-slate-200 text-xs">
                          <thead className="bg-slate-50 text-slate-600">
                            <tr>
                              <th className="px-3 py-2 text-left font-semibold">Date</th>
                              <th className="px-3 py-2 text-left font-semibold">Roll ID</th>
                              <th className="px-3 py-2 text-left font-semibold">Product</th>
                              <th className="px-3 py-2 text-right font-semibold">Length</th>
                              <th className="px-3 py-2 text-left font-semibold">PO / Note</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {detailModal.purchaseHistory.map((tx) => (
                              <tr key={tx._id}>
                                <td className="px-3 py-2 text-slate-600">
                                  {formatDate(tx.createdAt)}
                                </td>
                                <td className="px-3 py-2 font-mono font-medium">
                                  {tx.roll?.rollId || '—'}
                                </td>
                                <td className="px-3 py-2">
                                  {tx.product?.sku} — {tx.product?.name}
                                </td>
                                <td className="px-3 py-2 text-right font-semibold">
                                  {formatMetres(tx.quantity)}
                                </td>
                                <td className="px-3 py-2 text-slate-500">
                                  {tx.roll?.purchaseRef || tx.note || '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
