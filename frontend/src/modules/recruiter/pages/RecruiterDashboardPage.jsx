import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Users,
  Clock,
  CheckCircle2,
  Calendar,
  Award,
  PlusCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { SkeletonCard } from '../../../components/ui/Feedback';
import { formatDate, formatLabel, getScoreColor, getStatusBadgeClass } from '../../../utils/formatters';

export function RecruiterDashboardPage({ analyticsOnly = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get('/recruiter/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <SkeletonCard count={4} />;
  if (!data) return null;

  const { recruiter, stats, charts, recentApplications } = data;

  const kpis = [
    { label: 'Active Jobs', value: stats.activeJobs, icon: Briefcase, color: 'bg-blue-50 text-blue-600' },
    { label: 'Total Applicants', value: stats.totalApplicants, icon: Users, color: 'bg-navy-800/10 text-navy-800' },
    { label: 'Pending Review', value: stats.pendingApplications, icon: Clock, color: 'bg-amber-50 text-amber-600' },
    { label: 'Shortlisted', value: stats.shortlistedCandidates, icon: CheckCircle2, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Interviews', value: stats.interviewCandidates, icon: Calendar, color: 'bg-purple-50 text-purple-600' },
    { label: 'Selected', value: stats.selectedCandidates, icon: Award, color: 'bg-emerald-50 text-emerald-600' },
  ];

  return (
    <div className="space-y-6">
      {!analyticsOnly && (
        <div className="card p-6 bg-gradient-to-r from-navy-900 to-navy-800 text-white border-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">{recruiter.company_name || 'Set Up Your Company Profile'}</h2>
            <p className="text-sm text-slate-300 mt-1">
              {recruiter.designation || 'Recruiter'} • Shortlisting Rate: {stats.shortlistingRate}%
            </p>
          </div>
          <div className="flex gap-2.5">
            <Link to="/recruiter/jobs/new" className="btn-accent">
              <PlusCircle className="h-4 w-4" /> Post New Job
            </Link>
            <Link to="/recruiter/jobs" className="btn-secondary bg-white/10 text-white border-white/20 hover:bg-white/20">
              View Rankings
            </Link>
          </div>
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
          <h3 className="text-base font-bold text-navy-900 mb-4">Applicants Per Job Posting</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.applicantsPerJob}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="title" tick={{ fontSize: 11 }} interval={0} angle={-10} textAnchor="end" height={55} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="applicants" name="Applicants" fill="#1d3a7d" radius={[6, 6, 0, 0]} />
                <Bar dataKey="shortlisted" name="Shortlisted" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-base font-bold text-navy-900 mb-4">Applicant Score Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.scoreDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="bucket" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Candidates" fill="#0f766e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recruitment Pipeline & Recent Applicants */}
      {!analyticsOnly && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-navy-900">Recent Applications</h3>
            <Link to="/recruiter/jobs" className="text-sm font-semibold text-blue-600 hover:underline">
              Manage All Jobs →
            </Link>
          </div>
          {recentApplications.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No applications received yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Applicant</th>
                    <th className="px-4 py-3">Job Title</th>
                    <th className="px-4 py-3">Algo Score</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Applied</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentApplications.map((app) => (
                    <tr key={app.id}>
                      <td className="px-4 py-3 font-semibold text-navy-900">{app.student_name}</td>
                      <td className="px-4 py-3 text-slate-700">{app.job_title}</td>
                      <td className="px-4 py-3">
                        {app.final_score !== null ? (
                          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${getScoreColor(app.final_score)}`}>
                            {Math.round(app.final_score)}%
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(app.status)}`}>
                          {formatLabel(app.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{formatDate(app.applied_at)}</td>
                      <td className="px-4 py-3 text-right">
                        <Link to={`/recruiter/applications/${app.id}`} className="btn-secondary py-1 px-3 text-xs">
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
