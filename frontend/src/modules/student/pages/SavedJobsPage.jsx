import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2, MapPin, Building2 } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { EmptyState, SkeletonCard } from '../../../components/ui/Feedback';
import { formatLabel, formatSalary } from '../../../utils/formatters';

export function SavedJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/student/saved-jobs');
      setJobs(res.data.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUnsave = async (jobId) => {
    try {
      await api.post(`/jobs/${jobId}/save`);
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      showToast('Removed from saved jobs.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <SkeletonCard count={3} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-navy-900">Saved Jobs</h2>
        <p className="text-sm text-slate-600">Jobs you bookmarked for later review.</p>
      </div>
      {jobs.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs"
          description="Bookmark interesting jobs while browsing to keep track of them here."
          action={<Link to="/jobs" className="btn-primary">Browse Jobs</Link>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <div key={job.id} className="card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between">
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                    {formatLabel(job.job_type)}
                  </span>
                  <button onClick={() => handleUnsave(job.id)} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <Link to={`/jobs/${job.id}`} className="block mt-3 text-base font-bold text-navy-900 hover:text-blue-600">
                  {job.title}
                </Link>
                <p className="text-xs text-slate-600 mt-1 flex items-center gap-1"><Building2 className="h-3.5 w-3.5" /> {job.company_name}</p>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {job.location}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">{formatSalary(job.salary_min, job.salary_max, job.salary_currency)}</span>
                <Link to={`/jobs/${job.id}`} className="font-semibold text-blue-600 hover:underline">View →</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
