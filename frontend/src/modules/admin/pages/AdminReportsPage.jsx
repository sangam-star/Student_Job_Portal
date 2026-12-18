import React, { useEffect, useState } from 'react';
import { Flag } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { EmptyState, SkeletonTable } from '../../../components/ui/Feedback';
import { formatDate, formatLabel, getStatusBadgeClass } from '../../../utils/formatters';

export function AdminReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/reports');
      setReports(res.data.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpdate = async (id, status) => {
    try {
      await api.put(`/admin/reports/${id}`, { status, resolution_notes: `Marked ${status} by admin` });
      showToast(`Report ${status}.`);
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <SkeletonTable rows={4} />;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-navy-900">Reported Content Moderation</h2>
      {reports.length === 0 ? (
        <EmptyState icon={Flag} title="No reports filed" description="User-reported jobs or accounts will appear here." />
      ) : (
        <div className="card divide-y divide-slate-100">
          {reports.map((r) => (
            <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-navy-900 text-sm">{r.reason}</span>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(r.status)}`}>
                    {formatLabel(r.status)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Target: {r.target_type} #{r.target_id} • Reported by {r.reporter_name} on {formatDate(r.created_at)}
                </p>
                {r.description && <p className="text-xs text-slate-500 mt-1">{r.description}</p>}
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleUpdate(r.id, 'resolved')} className="btn-primary py-1.5 px-3 text-xs">
                  Resolve
                </button>
                <button onClick={() => handleUpdate(r.id, 'dismissed')} className="btn-secondary py-1.5 px-3 text-xs">
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
