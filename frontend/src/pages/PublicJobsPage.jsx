import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Building2, Clock, Bookmark, Sparkles, Filter } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { SkeletonCard, EmptyState } from '../components/ui/Feedback';
import api from '../services/api';
import { formatDate, formatLabel, formatSalary, getScoreColor } from '../utils/formatters';

export function PublicJobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('category_id') || '');
  const [jobType, setJobType] = useState(searchParams.get('job_type') || '');
  const [workMode, setWorkMode] = useState(searchParams.get('work_mode') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');

  const page = Number(searchParams.get('page') || 1);

  useEffect(() => {
    api.get('/jobs/categories').then((res) => setCategories(res.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (location) params.set('location', location);
    if (categoryId) params.set('category_id', categoryId);
    if (jobType) params.set('job_type', jobType);
    if (workMode) params.set('work_mode', workMode);
    if (sort) params.set('sort', sort);
    params.set('page', String(page));

    api
      .get(`/jobs?${params.toString()}`)
      .then((res) => {
        setJobs(res.data.data.jobs || []);
        setPagination(res.data.data.pagination || { total: 0, page: 1, totalPages: 1 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [searchParams]);

  const applyFilters = (e) => {
    if (e) e.preventDefault();
    const next = new URLSearchParams();
    if (q.trim()) next.set('q', q.trim());
    if (location.trim()) next.set('location', location.trim());
    if (categoryId) next.set('category_id', categoryId);
    if (jobType) next.set('job_type', jobType);
    if (workMode) next.set('work_mode', workMode);
    if (sort) next.set('sort', sort);
    next.set('page', '1');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setQ('');
    setLocation('');
    setCategoryId('');
    setJobType('');
    setWorkMode('');
    setSort('newest');
    setSearchParams({});
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">Browse Student Opportunities</h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter internships, part-time jobs, and fresher roles across verified organizations.
          </p>
        </div>

        {/* Filter Bar */}
        <form onSubmit={applyFilters} className="card p-5 mb-6 space-y-4">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="relative md:col-span-2">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search job title, skills, or company..."
                className="input-field pl-10"
              />
            </div>
            <div className="relative">
              <MapPin className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location (e.g. Kathmandu)"
                className="input-field pl-10"
              />
            </div>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="input-field"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-4 items-center">
            <select value={jobType} onChange={(e) => setJobType(e.target.value)} className="input-field">
              <option value="">All Job Types</option>
              <option value="internship">Internship</option>
              <option value="full_time">Full Time</option>
              <option value="part_time">Part Time</option>
              <option value="contract">Contract</option>
            </select>
            <select value={workMode} onChange={(e) => setWorkMode(e.target.value)} className="input-field">
              <option value="">All Work Modes</option>
              <option value="onsite">On-site</option>
              <option value="hybrid">Hybrid</option>
              <option value="remote">Remote</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field">
              <option value="newest">Newest First</option>
              <option value="salary_desc">Highest Salary</option>
              <option value="deadline_asc">Closing Soon</option>
              <option value="popular">Most Viewed</option>
            </select>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1">
                <Filter className="h-4 w-4" /> Apply
              </button>
              <button type="button" onClick={resetFilters} className="btn-secondary">
                Reset
              </button>
            </div>
          </div>
        </form>

        <div className="mb-4 text-sm text-slate-600">
          Showing <span className="font-semibold text-slate-900">{jobs.length}</span> of{' '}
          <span className="font-semibold text-slate-900">{pagination.total}</span> open positions
        </div>

        {loading ? (
          <SkeletonCard count={6} />
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching jobs found"
            description="Try adjusting your search keywords, location, or filters."
            action={
              <button onClick={resetFilters} className="btn-primary">
                Clear All Filters
              </button>
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <Link
                key={job.id}
                to={`/jobs/${job.id}`}
                className="card p-6 flex flex-col justify-between hover:shadow-elevated transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                      {formatLabel(job.job_type)}
                    </span>
                    {job.match_score !== null && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${getScoreColor(
                          job.match_score
                        )}`}
                      >
                        <Sparkles className="h-3 w-3" /> {Math.round(job.match_score)}% Match
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-navy-900">{job.title}</h3>
                  <p className="mt-1 text-sm text-slate-600 flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-slate-400" />
                    {job.company_name}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                    <span className="bg-slate-100 px-2 py-1 rounded-md flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {job.location}
                    </span>
                    <span className="bg-slate-100 px-2 py-1 rounded-md flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {formatLabel(job.work_mode)}
                    </span>
                  </div>
                  {job.skills?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {job.skills.slice(0, 4).map((s) => (
                        <span key={s.id} className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {s.name}
                        </span>
                      ))}
                      {job.skills.length > 4 && (
                        <span className="text-[11px] text-slate-400">+{job.skills.length - 4} more</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}
                  </span>
                  <span className="text-slate-500">Due {formatDate(job.application_deadline)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            {Array.from({ length: pagination.totalPages }).map((_, idx) => {
              const p = idx + 1;
              return (
                <button
                  key={p}
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.set('page', String(p));
                    setSearchParams(next);
                  }}
                  className={`h-9 w-9 rounded-lg text-sm font-semibold transition ${
                    p === pagination.page
                      ? 'bg-navy-800 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
