import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { SkeletonTable } from '../../../components/ui/Feedback';
import { formatDate, formatLabel, getScoreColor, getStatusBadgeClass } from '../../../utils/formatters';

export function AdminApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (status) params.set('status', status);
      const res = await api.get(`/admin/applications?${params.toString()}`);
      setApplications(res.data.data.applications || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-navy-900">Platform Application Monitoring</h2>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input type="text" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} placeholder="Student, job, company..." className="input-field pl-9 py-2" />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field w-40 py-2">
            <option value="">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="interview_scheduled">Interview Scheduled</option>
            <option value="selected">Selected</option>
            <option value="rejected">Rejected</option>
          </select>
          <button onClick={load} className="btn-secondary py-2">Search</button>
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
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Job & Company</th>
                  <th className="px-5 py-3.5">Ranking Score</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Applied Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((a) => (
                  <tr key={a.id}>
                    <td className="px-5 py-4">
                      <p className="font-bold text-navy-900">{a.student_name}</p>
                      <p className="text-xs text-slate-500">{a.student_email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">{a.job_title}</p>
                      <p className="text-xs text-slate-500">{a.company_name}</p>
                    </td>
                    <td className="px-5 py-4">
                      {a.final_score !== null ? (
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${getScoreColor(a.final_score)}`}>
                          {Math.round(a.final_score)}%
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(a.status)}`}>
                        {formatLabel(a.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">{formatDate(a.applied_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
