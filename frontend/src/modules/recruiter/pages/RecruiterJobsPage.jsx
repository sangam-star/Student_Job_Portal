import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Award, Edit3, Users, Briefcase } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { EmptyState, SkeletonTable } from '../../../components/ui/Feedback';
import { formatDate, formatLabel, getStatusBadgeClass } from '../../../utils/formatters';

export function RecruiterJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get('/recruiter/jobs')
      .then((res) => setJobs(res.data.data || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <SkeletonTable rows={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy-900">Manage Job Vacancies</h2>
          <p className="text-sm text-slate-600">Review applicants, run weighted ranking, and manage postings.</p>
        </div>
        <Link to="/recruiter/jobs/new" className="btn-primary">
          <PlusCircle className="h-4 w-4" /> Post New Job
        </Link>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs posted yet"
          description="Create your first job vacancy to begin receiving and ranking student applicants."
          action={<Link to="/recruiter/jobs/new" className="btn-primary">Create Job Posting</Link>}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Job Title</th>
                  <th className="px-5 py-3.5">Type / Mode</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Applicants</th>
                  <th className="px-5 py-3.5">Deadline</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-bold text-navy-900">{job.title}</p>
                      <p className="text-xs text-slate-500">{job.category_name} • {job.location}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      {formatLabel(job.job_type)} • {formatLabel(job.work_mode)}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(job.status)}`}>
                        {formatLabel(job.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 font-semibold text-navy-900">
                        <Users className="h-4 w-4 text-blue-600" /> {job.applicants_count}
                      </span>
                      <span className="text-xs text-slate-500 ml-1">({job.shortlisted_count} shortlisted)</span>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{formatDate(job.application_deadline)}</td>
                    <td className="px-5 py-4 text-right space-x-2">
                      <Link to={`/recruiter/jobs/${job.id}/rankings`} className="btn-primary py-1.5 px-3 text-xs">
                        <Award className="h-3.5 w-3.5" /> Rank Applicants
                      </Link>
                      <Link to={`/recruiter/jobs/${job.id}/edit`} className="btn-secondary py-1.5 px-3 text-xs">
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </Link>
                    </td>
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
