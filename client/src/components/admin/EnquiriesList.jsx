import { useCallback, useEffect, useState } from 'react';
import { Inbox, Mail, Phone, Building2 } from 'lucide-react';
import { fetchEnquiries } from '../../api/inventoryApi';
import { extractErrorMessage } from '../../api/client';
import { formatDateTime } from '../../utils/format';
import { TableSkeleton } from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';
import EmptyState from '../ui/EmptyState';
import Pagination from '../ui/Pagination';

export default function EnquiriesList() {
  const [enquiries, setEnquiries] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchEnquiries({ page, limit: 20 });
      setEnquiries(data.items || []);
      setPagination(
        data.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 }
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Website Sales Enquiries
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Inbound Tier 1 & Tier 2 automotive supplier requests submitted from the Motobond Industries landing page.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={5} cols={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadEnquiries} />
      ) : enquiries.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No enquiries received yet"
          description="Submissions from the landing page contact form will appear here."
        />
      ) : (
        <div className="space-y-4">
          {enquiries.map((item) => (
            <div
              key={item._id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{item.name}</h2>
                  <p className="text-xs font-medium text-blue-700 flex items-center gap-1.5 mt-0.5">
                    <Building2 className="h-3.5 w-3.5" />
                    {item.company}
                  </p>
                </div>
                <span className="text-xs text-slate-500">
                  {formatDateTime(item.createdAt)}
                </span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-lg p-3.5 border border-slate-100">
                {item.message}
              </p>
              <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                <span className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {item.email}
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {item.phone}
                </span>
              </div>
            </div>
          ))}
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
