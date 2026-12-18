import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Send,
  Clock,
  CheckCircle2,
  Calendar,
  Bookmark,
  ArrowRight,
  AlertTriangle,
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
import { formatDate, formatLabel, getScoreColor } from '../../../utils/formatters';

export function StudentDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get('/student/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <SkeletonCard count={4} />;
  if (!data) return null;

  const { profile, completion, stats, recommendedJobs, recentJobs, statusChart, skillDistribution, topMissingSkills } = data;

  const statCards = [
    { label: 'Total Applications', value: stats.totalApplications, icon: Send, color: 'text-blue-600 bg-blue-50' },
    { label: 'Pending Review', value: stats.pendingApplications, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { label: 'Shortlisted', value: stats.shortlistedApplications, icon: CheckCircle2, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Interviews', value: stats.interviewInvitations, icon: Calendar, color: 'text-purple-600 bg-purple-50' },
    { label: 'Saved Jobs', value: stats.savedJobs, icon: Bookmark, color: 'text-emerald-600 bg-emerald-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome & Profile Completion Banner */}
      <div className="card p-6 bg-gradient-to-r from-navy-900 to-navy-800 text-white border-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold">Welcome back, {profile.full_name}</h2>
            <p className="mt-1 text-sm text-slate-300">
              {profile.headline || 'Build your academic profile to improve TF-IDF job match scores.'}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link to="/student/recommendations" className="btn-accent">
              <Sparkles className="h-4 w-4" /> View Matches
            </Link>
            <Link to="/student/profile" className="btn-secondary bg-white/10 text-white border-white/20 hover:bg-white/20">
              Edit Profile
            </Link>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
            <span>Profile Completion</span>
            <span>{completion.percentage}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-navy-950/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-400 transition-all duration-500"
              style={{ width: `${completion.percentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{s.label}</span>
                <div className={`p-2 rounded-lg ${s.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold text-navy-900">{s.value}</p>
            </div>
          );
        })}
      </div>

      {/* Top Recommended Jobs */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-navy-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blue-600" />
              Personalized Job Recommendations
            </h3>
            <p className="text-xs text-slate-500">Ranked using TF-IDF Cosine Similarity & structured compatibility</p>
          </div>
          <Link to="/student/recommendations" className="text-sm font-semibold text-blue-600 hover:underline flex items-center gap-1">
            See all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {recommendedJobs.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No recommendations available yet. Add skills and education to your profile or browse open jobs.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recommendedJobs.map((rec) => (
              <div key={rec.jobId} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Link to={`/jobs/${rec.jobId}`} className="font-bold text-navy-900 hover:text-blue-600">
                      {rec.job.title}
                    </Link>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${getScoreColor(rec.finalScore)}`}>
                      {Math.round(rec.finalScore)}% Match
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {rec.recommendationCategory}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {rec.job.company_name} • {rec.job.location} ({formatLabel(rec.job.work_mode)})
                  </p>
                  <p className="text-xs text-slate-500">{rec.explanation}</p>
                </div>
                <Link to={`/jobs/${rec.jobId}`} className="btn-secondary shrink-0 text-xs py-2">
                  View & Apply
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Charts & Insights */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h3 className="text-base font-bold text-navy-900 mb-4">Application Status Overview</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1d3a7d" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-navy-900">Skill Gap Insights</h3>
            <p className="text-xs text-slate-500">Most requested skills missing from your profile across top jobs</p>
            {topMissingSkills.length === 0 ? (
              <p className="mt-4 text-sm text-emerald-700 bg-emerald-50 p-3 rounded-lg">
                Great coverage! Your profile covers the top requested skills.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {topMissingSkills.map((item) => (
                  <div key={item.skill} className="flex items-center justify-between text-sm bg-slate-50 px-3 py-2 rounded-lg">
                    <span className="font-medium text-slate-800 flex items-center gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                      {item.skill}
                    </span>
                    <span className="text-xs text-slate-500">Requested in {item.demandCount} matched jobs</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h4 className="text-sm font-bold text-navy-900 mb-2">Your Skill Categories</h4>
            <div className="flex flex-wrap gap-2">
              {skillDistribution.map((s) => (
                <span key={s.category} className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  {formatLabel(s.category)}: {s.count}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recently Posted Jobs */}
      <div className="card p-6">
        <h3 className="text-base font-bold text-navy-900 mb-4">Recently Posted Opportunities</h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recentJobs.map((j) => (
            <Link key={j.id} to={`/jobs/${j.id}`} className="rounded-xl border border-slate-200 p-4 hover:border-blue-300 transition">
              <span className="text-[11px] font-semibold text-blue-600">{formatLabel(j.job_type)}</span>
              <h4 className="mt-1 font-bold text-navy-900 text-sm">{j.title}</h4>
              <p className="text-xs text-slate-600 mt-0.5">{j.company_name} • {j.location}</p>
              <p className="text-[11px] text-slate-400 mt-2">Deadline {formatDate(j.application_deadline)}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
