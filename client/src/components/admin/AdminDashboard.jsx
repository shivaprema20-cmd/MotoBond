import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Layers,
  Ruler,
  IndianRupee,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { fetchDashboardSummary } from '../../api/inventoryApi';
import { extractErrorMessage } from '../../api/client';
import { formatCurrency, formatDateTime, formatMetres } from '../../utils/format';
import { CardSkeleton, TableSkeleton } from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';
import StatusBadge from '../ui/StatusBadge';

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardSkeleton count={4} />
        <TableSkeleton rows={6} cols={5} />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadSummary} />;
  }

  const { kpis, lowStockProducts, recentMovements, charts } = summary;

  const statCards = [
    {
      label: 'Active Products',
      value: kpis.totalProducts.toLocaleString('en-IN'),
      sub: `${kpis.totalVendors} active suppliers`,
      icon: Package,
      iconBg: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Available Rolls',
      value: kpis.totalAvailableRolls.toLocaleString('en-IN'),
      sub: 'Across all warehouses',
      icon: Layers,
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Available Metres',
      value: formatMetres(kpis.totalAvailableMetres),
      sub: 'Excludes consumed & damaged',
      icon: Ruler,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Inventory Value',
      value: formatCurrency(kpis.totalInventoryValue),
      sub: `${kpis.lowStockCount} SKU(s) below minimum`,
      icon: IndianRupee,
      iconBg: 'bg-orange-50 text-orange-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Motobond Executive Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time roll availability, stock valuation, category distribution, and movement trends.
          </p>
        </div>
        {kpis.lowStockCount > 0 && (
          <Link
            to="/admin/low-stock"
            className="inline-flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3.5 py-2 text-sm font-semibold text-orange-800 hover:bg-orange-100 transition focus-ring"
          >
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            {kpis.lowStockCount} Low-Stock Alert{kpis.lowStockCount > 1 ? 's' : ''}
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-sm transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </span>
                <div
                  className={`h-9 w-9 rounded-lg flex items-center justify-center ${card.iconBg}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stock by Category */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Available Stock by Category
              </h2>
              <p className="text-xs text-slate-500">
                Total available metres per automotive tape family
              </p>
            </div>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={charts.stockByCategory}
                margin={{ top: 10, right: 12, left: 0, bottom: 28 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  angle={-22}
                  textAnchor="end"
                  interval={0}
                  height={56}
                />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  formatter={(value, name) =>
                    name === 'totalMetres'
                      ? [formatMetres(value), 'Available Metres']
                      : [value, name]
                  }
                  contentStyle={{
                    borderRadius: '0.75rem',
                    borderColor: '#E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="totalMetres"
                  name="Available Metres"
                  fill="#2563EB"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Movements Over Time */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Stock Movements (Last 14 Days)
              </h2>
              <p className="text-xs text-slate-500">
                Daily inward receipts vs. tape cuts (metres)
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={charts.movementsOverTime}
                margin={{ top: 10, right: 12, left: 0, bottom: 10 }}
              >
                <defs>
                  <linearGradient id="receiptGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="cutGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EA580C" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#EA580C" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  tickFormatter={(d) => d.slice(5)}
                />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  formatter={(value) => formatMetres(value)}
                  contentStyle={{
                    borderRadius: '0.75rem',
                    borderColor: '#E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="RECEIPT"
                  name="Receipts (m)"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fill="url(#receiptGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="CUT"
                  name="Cuts (m)"
                  stroke="#EA580C"
                  strokeWidth={2}
                  fill="url(#cutGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Low Stock & Recent Movements */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Low Stock List */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Low-Stock Attention List
              </h2>
              <p className="text-xs text-slate-500">
                Active SKUs below minimum metre threshold
              </p>
            </div>
            <Link
              to="/admin/low-stock"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View All ({lowStockProducts.length})
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 text-center">
              All active products are above their minimum stock threshold.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockProducts.slice(0, 6).map((item) => (
                <div
                  key={item._id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-700">
                        {item.sku}
                      </span>
                      <StatusBadge status="LOW_STOCK" />
                    </div>
                    <p className="text-sm font-medium text-slate-900 truncate mt-0.5">
                      {item.name}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-orange-700">
                      {formatMetres(item.totalAvailableMetres)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Min: {formatMetres(item.minStockLevel)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Movements */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Recent Stock Movements
              </h2>
              <p className="text-xs text-slate-500">
                Latest 10 transactions across receipts, cuts & adjustments
              </p>
            </div>
            <Link
              to="/admin/history"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Full Ledger
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentMovements.map((tx) => (
              <div
                key={tx._id}
                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={tx.type} />
                    <span className="font-mono text-xs text-slate-500">
                      {tx.roll?.rollId}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 truncate mt-1">
                    {tx.product?.name || 'Product'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatDateTime(tx.createdAt)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {formatMetres(tx.quantity)}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatMetres(tx.lengthBefore)} → {formatMetres(tx.lengthAfter)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
