import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Trash2, Search } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { SkeletonTable } from '../../../components/ui/Feedback';
import { formatDate, formatLabel, getStatusBadgeClass } from '../../../utils/formatters';

export function AdminJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (q.trim()) params.set('q', q.trim());
      const res = await api.get(`/admin/jobs?${params.toString()}`);
      setJobs(res.data.data.jobs || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleModerate = async (jobId, status) => {
    try {
      await api.put(`/admin/jobs/${jobId}/approve`, { status });
      showToast(`Job marked as ${status}.`);
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/jobs/${deleteTarget.id}`);
      showToast('Job listing removed.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-navy-900">Job Management & Moderation</h2>
          <p className="text-sm text-slate-600">Approve pending vacancies or remove policy-violating listings.</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input type="text" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} placeholder="Search job or company..." className="input-field pl-9 py-2" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-40 py-2">
            <option value="">All Statuses</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="published">Published</option>
            <option value="rejected">Rejected</option>
            <option value="closed">Closed</option>
          </select>
          <button onClick={load} className="btn-secondary py-2">Filter</button>
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={5} />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Job & Company</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Apps</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Deadline</th>
                  <th className="px-5 py-3.5 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td className="px-5 py-4">
                      <p className="font-bold text-navy-900">{j.title}</p>
                      <p className="text-xs text-slate-500">{j.company_name} • by {j.recruiter_name}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">{j.category_name}</td>
                    <td className="px-5 py-4 font-semibold">{j.applications_count}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(j.status)}`}>
                        {formatLabel(j.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">{formatDate(j.application_deadline)}</td>
                    <td className="px-5 py-4 text-right space-x-1.5">
                      {j.status !== 'published' && (
                        <button onClick={() => handleModerate(j.id, 'published')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-2.5 py-1.5 text-xs font-semibold hover:bg-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                      )}
                      {j.status !== 'rejected' && (
                        <button onClick={() => handleModerate(j.id, 'rejected')} className="inline-flex items-center gap-1 rounded-lg border border-amber-200 text-amber-700 px-2.5 py-1.5 text-xs font-semibold hover:bg-amber-50">
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      )}
                      <button onClick={() => setDeleteTarget(j)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Job Posting?"
        message={`Permanently delete "${deleteTarget?.title}" and all associated applications?`}
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
