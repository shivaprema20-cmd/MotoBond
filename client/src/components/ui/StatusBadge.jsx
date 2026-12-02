const BADGE_MAP = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CONSUMED: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  DAMAGED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  LOW_STOCK: 'bg-orange-50 text-orange-700 ring-orange-600/25',
  IN_STOCK: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  INACTIVE: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  RECEIPT: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  CUT: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  ADJUSTMENT: 'bg-amber-50 text-amber-800 ring-amber-600/25',
  DAMAGE: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

const LABEL_MAP = {
  LOW_STOCK: 'Low Stock',
  IN_STOCK: 'Healthy',
};

export default function StatusBadge({ status, label }) {
  const style =
    BADGE_MAP[status] || 'bg-slate-100 text-slate-700 ring-slate-500/20';
  const text = label || LABEL_MAP[status] || status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-75" />
      {text}
    </span>
  );
}
