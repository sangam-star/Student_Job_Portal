import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Building2,
  Briefcase,
  Send,
  Clock,
  CheckCircle2,
  Flag,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import api from "../../../services/api";
import { useToast } from "../../../context/ToastContext";
import { SkeletonCard } from "../../../components/ui/Feedback";
import { formatDate } from '../../../utils/formatters';

export function AdminDashboardPage({ analyticsOnly = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <SkeletonCard count={4} />;
  if (!data) return null;

  const { stats, charts, recentLogs } = data;

  const kpis = [
    { label: 'Total Students', value: stats.totalStudents, icon: GraduationCap, color: 'bg-blue-50 text-blue-600' },
    { label: 'Total Recruiters', value: stats.totalRecruiters, icon: Building2, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Total Jobs', value: stats.totalJobs, icon: Briefcase, color: 'bg-navy-800/10 text-navy-800' },
    { label: 'Active Jobs', value: stats.activeJobs, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Applications', value: stats.totalApplications, icon: Send, color: 'bg-purple-50 text-purple-600' },
    { label: 'Pending Approvals', value: stats.pendingJobApprovals, icon: Clock, color: 'bg-amber-50 text-amber-600' },
  ];

  return (
    <div className="space-y-6">
      {!analyticsOnly && stats.pendingJobApprovals > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-amber-900">
            <strong>{stats.pendingJobApprovals} job posting(s)</strong> and{' '}
            <strong>{stats.pendingReports} report(s)</strong> require administrative review.
          </div>
          <Link to="/admin/jobs" className="btn-primary py-2 text-xs shrink-0">
            Review Job Queue
          </Link>
        </div>
      )}

      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="card p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{k.label}</span>
                <div className={`p-2 rounded-lg ${k.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold text-navy-900">{k.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h3 className="text-base font-bold text-navy-900 mb-4">Most Popular Job Categories</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.popularCategories}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-12} textAnchor="end" height={55} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="jobs" name="Jobs" fill="#1d3a7d" radius={[6, 6, 0, 0]} />
                <Bar dataKey="applications" name="Applications" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-base font-bold text-navy-900 mb-4">Recruiter Activity by Company</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.recruiterActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="company" tick={{ fontSize: 11 }} interval={0} angle={-10} textAnchor="end" height={55} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="jobs" name="Jobs Posted" fill="#0f766e" radius={[6, 6, 0, 0]} />
                <Bar dataKey="applications" name="Applications" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-base font-bold text-navy-900 mb-4">User Growth Trend</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.userGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="students" name="Students" stroke="#2563eb" strokeWidth={2} />
                <Line type="monotone" dataKey="recruiters" name="Recruiters" stroke="#0f766e" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-base font-bold text-navy-900 mb-4">Applications Over Last 30 Days</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.applicationTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="applications" name="Applications" stroke="#1d3a7d" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {!analyticsOnly && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-navy-900">Recent Administrative Activity</h3>
            <Link to="/admin/logs" className="text-sm font-semibold text-blue-600 hover:underline">
              Full Logs →
            </Link>
          </div>
          <div className="divide-y divide-slate-100 text-sm">
            {recentLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-navy-900">{log.action}</span>
                  <span className="text-slate-500 ml-2 text-xs">
                    by {log.actor_name || 'System'} ({log.entity_type} #{log.entity_id || '—'})
                  </span>
                </div>
                <span className="text-xs text-slate-400">{formatDate(log.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
