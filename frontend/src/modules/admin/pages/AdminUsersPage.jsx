import React, { useEffect, useState } from 'react';
import { Search, ShieldCheck, Ban, CheckCircle2 } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { SkeletonTable } from '../../../components/ui/Feedback';
import { formatDate, formatLabel, getStatusBadgeClass } from '../../../utils/formatters';

export function AdminUsersPage({ roleFilter = 'student' }) {
  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [confirmUser, setConfirmUser] = useState(null);
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ role: roleFilter, page: String(page), limit: '15' });
      if (q.trim()) params.set('q', q.trim());
      if (statusFilter) params.set('status', statusFilter);

      const [uRes, cRes] = await Promise.all([
        api.get(`/admin/users?${params.toString()}`),
        roleFilter === 'recruiter' ? api.get('/admin/companies') : Promise.resolve(null),
      ]);

      setUsers(uRes.data.data.users || []);
      setPagination(uRes.data.data.pagination || { totalPages: 1 });
      if (cRes) setCompanies(cRes.data.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [roleFilter, page, statusFilter]);

  const handleToggleStatus = async () => {
    if (!confirmUser) return;
    const nextStatus = confirmUser.status === 'active' ? 'suspended' : 'active';
    try {
      await api.put(`/admin/users/${confirmUser.id}/status`, { status: nextStatus });
      showToast(`User account ${nextStatus}.`);
      setConfirmUser(null);
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleVerifyRecruiter = async (userId, current) => {
    try {
      await api.put(`/admin/recruiters/${userId}/verify`, { is_verified: !current });
      showToast(`Recruiter ${!current ? 'verified' : 'unverified'}.`);
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleVerifyCompany = async (companyId, verification_status) => {
    try {
      await api.put(`/admin/companies/${companyId}/verify`, { verification_status });
      showToast(`Company marked as ${verification_status}.`);
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-navy-900">
            {roleFilter === 'student' ? 'Student Accounts' : 'Recruiter Accounts & Company Verification'}
          </h2>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
              placeholder="Search name or email..."
              className="input-field pl-9 py-2"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-36 py-2">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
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
                  <th className="px-5 py-3.5">Name / Email</th>
                  <th className="px-5 py-3.5">
                    {roleFilter === 'student' ? 'Profile Completion' : 'Company & Verification'}
                  </th>
                  <th className="px-5 py-3.5">Account Status</th>
                  <th className="px-5 py-3.5">Joined</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-4">
                      <p className="font-bold text-navy-900">{u.full_name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      {roleFilter === 'student' ? (
                        <span className="font-semibold text-navy-800">{u.profile_completion_percentage ?? 0}% complete</span>
                      ) : (
                        <div>
                          <p className="font-semibold text-slate-800">{u.company_name || 'No company linked'}</p>
                          <span className={u.recruiter_verified ? 'text-emerald-700 font-semibold' : 'text-amber-700'}>
                            {u.recruiter_verified ? 'Verified Recruiter' : 'Pending Verification'}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(u.status)}`}>
                        {formatLabel(u.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">{formatDate(u.created_at)}</td>
                    <td className="px-5 py-4 text-right space-x-2">
                      {roleFilter === 'recruiter' && (
                        <button
                          onClick={() => handleVerifyRecruiter(u.id, Boolean(u.recruiter_verified))}
                          className="btn-secondary py-1.5 px-3 text-xs"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {u.recruiter_verified ? 'Unverify' : 'Verify'}
                        </button>
                      )}
                      <button
                        onClick={() => setConfirmUser(u)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          u.status === 'active'
                            ? 'border-rose-200 text-rose-600 hover:bg-rose-50'
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {u.status === 'active' ? <Ban className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                        {u.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {roleFilter === 'recruiter' && companies.length > 0 && (
        <div className="card p-6 space-y-4">
          <h3 className="text-lg font-bold text-navy-900">Company Verification Queue</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Industry</th>
                  <th className="px-4 py-3">Jobs</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Verify</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companies.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-bold text-navy-900">{c.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{c.industry}</td>
                    <td className="px-4 py-3 text-xs">{c.total_jobs}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(c.verification_status)}`}>
                        {formatLabel(c.verification_status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {c.verification_status !== 'verified' && (
                        <button onClick={() => handleVerifyCompany(c.id, 'verified')} className="btn-primary py-1 px-3 text-xs">
                          Verify
                        </button>
                      )}
                      {c.verification_status !== 'rejected' && (
                        <button onClick={() => handleVerifyCompany(c.id, 'rejected')} className="btn-secondary py-1 px-3 text-xs text-rose-600">
                          Reject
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

      {pagination.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: pagination.totalPages }).map((_, idx) => (
            <button
              key={idx + 1}
              onClick={() => setPage(idx + 1)}
              className={`h-8 w-8 rounded-lg text-xs font-bold ${
                page === idx + 1 ? 'bg-navy-800 text-white' : 'bg-white border border-slate-200'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmUser)}
        title={`${confirmUser?.status === 'active' ? 'Suspend' : 'Activate'} Account?`}
        message={`Are you sure you want to ${confirmUser?.status === 'active' ? 'suspend' : 'activate'} ${confirmUser?.full_name}?`}
        confirmLabel={confirmUser?.status === 'active' ? 'Suspend' : 'Activate'}
        danger={confirmUser?.status === 'active'}
        onConfirm={handleToggleStatus}
        onCancel={() => setConfirmUser(null)}
      />
    </div>
  );
}
