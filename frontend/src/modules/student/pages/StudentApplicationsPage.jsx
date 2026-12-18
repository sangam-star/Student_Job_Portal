import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Calendar, Eye, XCircle } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { EmptyState, SkeletonTable } from '../../../components/ui/Feedback';
import { formatDate, formatLabel, getStatusBadgeClass } from '../../../utils/formatters';

export function StudentApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [detailModal, setDetailModal] = useState(null);
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/student/applications');
      setApplications(res.data.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await api.put(`/student/applications/${withdrawTarget.id}/withdraw`);
      showToast('Application withdrawn.');
      setWithdrawTarget(null);
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setWithdrawing(false);
    }
  };

  const openDetails = async (id) => {
    try {
      const res = await api.get(`/student/applications/${id}`);
      setDetailModal(res.data.data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <SkeletonTable rows={5} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-navy-900">My Job Applications</h2>
        <p className="text-sm text-slate-600">Track status updates, interview schedules, and application history.</p>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No applications submitted yet"
          description="Browse open roles or view your personalized recommendations to start applying."
          action={<Link to="/student/recommendations" className="btn-primary">View Recommendations</Link>}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Job Role</th>
                  <th className="px-5 py-3.5">Company</th>
                  <th className="px-5 py-3.5">Applied On</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <Link to={`/jobs/${app.job_id}`} className="font-bold text-navy-900 hover:text-blue-600">
                        {app.job_title}
                      </Link>
                      <p className="text-xs text-slate-500">{formatLabel(app.job_type)} • {app.location}</p>
                      {app.interview_scheduled_at && (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                          <Calendar className="h-3 w-3" /> Interview: {new Date(app.interview_scheduled_at).toLocaleString()}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-slate-700">{app.company_name}</td>
                    <td className="px-5 py-4 text-slate-600">{formatDate(app.applied_at)}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(app.status)}`}>
                        {formatLabel(app.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right space-x-2">
                      <button onClick={() => openDetails(app.id)} className="btn-secondary py-1.5 px-3 text-xs">
                        <Eye className="h-3.5 w-3.5" /> Details
                      </button>
                      {!['selected', 'rejected', 'withdrawn'].includes(app.status) && (
                        <button
                          onClick={() => setWithdrawTarget(app)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Withdraw
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        title="Withdraw Application?"
        message={`Are you sure you want to withdraw your application for "${withdrawTarget?.job_title}"?`}
        confirmLabel="Withdraw"
        danger
        loading={withdrawing}
        onConfirm={handleWithdraw}
        onCancel={() => setWithdrawTarget(null)}
      />

      {detailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 backdrop-blur-sm p-4">
          <div className="card max-w-lg w-full p-6 max-h-[85vh] overflow-y-auto space-y-4">
            <h3 className="text-lg font-bold text-navy-900">{detailModal.application.job_title}</h3>
            <p className="text-xs text-slate-500">{detailModal.application.company_name}</p>
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Status Timeline</h4>
              <div className="space-y-2 border-l-2 border-blue-200 pl-3">
                {detailModal.history.map((h) => (
                  <div key={h.id} className="text-xs">
                    <p className="font-semibold text-navy-900">{formatLabel(h.new_status)}</p>
                    <p className="text-slate-500">{h.remarks} • {formatDate(h.changed_at)}</p>
                  </div>
                ))}
              </div>
            </div>
            {detailModal.interviews?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Interview Details</h4>
                {detailModal.interviews.map((iv) => (
                  <div key={iv.id} className="rounded-lg bg-purple-50 border border-purple-200 p-3 text-xs space-y-1">
                    <p className="font-bold text-purple-900">{formatLabel(iv.interview_type)} Interview</p>
                    <p>When: {new Date(iv.scheduled_at).toLocaleString()} ({iv.duration_minutes} mins)</p>
                    <p>Where / Link: {iv.meeting_link_or_location}</p>
                    {iv.instructions && <p>Notes: {iv.instructions}</p>}
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end">
              <button onClick={() => setDetailModal(null)} className="btn-primary">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
