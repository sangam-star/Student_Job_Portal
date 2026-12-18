import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Clock,
  Calendar,
  Briefcase,
  Bookmark,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowLeft,
  Flag,
  Send,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatLabel, formatSalary, getScoreColor } from '../utils/formatters';

export function JobDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [studentContext, setStudentContext] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [applyOpen, setApplyOpen] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDesc, setReportDesc] = useState('');

  const loadJob = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/jobs/${id}`);
      setJob(res.data.data.job);
      setStudentContext(res.data.data.studentContext);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJob();
    if (user?.role === 'student') {
      api
        .get('/student/resumes')
        .then((res) => {
          const list = res.data.data || [];
          setResumes(list);
          const primary = list.find((r) => r.is_primary) || list[0];
          if (primary) setSelectedResumeId(String(primary.id));
        })
        .catch(() => {});
    }
  }, [id, user?.role]);

  const handleToggleSave = async () => {
    if (!user) return navigate('/login');
    try {
      const res = await api.post(`/jobs/${id}/save`);
      setStudentContext((prev) => ({ ...prev, is_saved: res.data.data.saved }));
      showToast(res.data.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/jobs/${id}/apply`, {
        resume_id: selectedResumeId ? Number(selectedResumeId) : null,
        cover_letter: coverLetter,
      });
      showToast('Application submitted successfully!');
      setApplyOpen(false);
      await loadJob();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    try {
      await api.post('/jobs/report', {
        target_type: 'job',
        target_id: Number(id),
        reason: reportReason,
        description: reportDesc,
      });
      showToast('Report submitted for admin review.');
      setReportOpen(false);
      setReportReason('');
      setReportDesc('');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-5xl w-full p-8">
          <div className="card h-96 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-3xl w-full p-8 text-center">
          <div className="card p-10">
            <h2 className="text-xl font-bold text-navy-900">Job not found</h2>
            <Link to="/jobs" className="btn-primary mt-4">Back to Jobs</Link>
          </div>
        </div>
      </div>
    );
  }

  const rec = studentContext?.recommendation;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-8 sm:px-6 lg:px-8">
        <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900 mb-5">
          <ArrowLeft className="h-4 w-4" /> Back to all jobs
        </Link>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Job Content */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      {formatLabel(job.job_type)}
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {job.category_name}
                    </span>
                  </div>
                  <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-navy-900">{job.title}</h1>
                  <p className="mt-1.5 text-base font-medium text-slate-700 flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-slate-400" />
                    {job.company_name}
                    {job.company_verified && (
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        Verified
                      </span>
                    )}
                  </p>
                </div>

                {user?.role === 'student' && (
                  <div className="flex items-center gap-2">
                    <button onClick={handleToggleSave} className="btn-secondary">
                      <Bookmark className={`h-4 w-4 ${studentContext?.is_saved ? 'fill-blue-600 text-blue-600' : ''}`} />
                      {studentContext?.is_saved ? 'Saved' : 'Save'}
                    </button>
                    {studentContext?.application ? (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Applied ({formatLabel(studentContext.application.status)})
                      </span>
                    ) : (
                      <button onClick={() => setApplyOpen(true)} className="btn-primary">
                        <Send className="h-4 w-4" /> Apply Now
                      </button>
                    )}
                  </div>
                )}

                {!user && (
                  <Link to="/login" className="btn-primary">
                    Sign In to Apply
                  </Link>
                )}
              </div>

              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                <div>
                  <span className="text-slate-500">Location</span>
                  <p className="mt-0.5 font-semibold text-slate-900 flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" /> {job.location}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Work Mode</span>
                  <p className="mt-0.5 font-semibold text-slate-900 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-slate-400" /> {formatLabel(job.work_mode)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Compensation</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Deadline</span>
                  <p className="mt-0.5 font-semibold text-slate-900 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" /> {formatDate(job.application_deadline)}
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-navy-900">Job Description</h2>
                  <p className="mt-2 text-sm text-slate-700 whitespace-pre-line leading-relaxed">{job.description}</p>
                </div>

                {job.responsibilities && (
                  <div>
                    <h2 className="text-lg font-bold text-navy-900">Key Responsibilities</h2>
                    <p className="mt-2 text-sm text-slate-700 whitespace-pre-line leading-relaxed">{job.responsibilities}</p>
                  </div>
                )}

                <div>
                  <h2 className="text-lg font-bold text-navy-900">Required & Preferred Skills</h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {job.skills?.map((s) => (
                      <span
                        key={s.id}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                          s.requirement_type === 'required'
                            ? 'bg-navy-800 text-white border-navy-800'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {s.name} ({s.requirement_type})
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {user && (
                <div className="mt-8 pt-4 border-t border-slate-100 flex justify-end">
                  <button
                    onClick={() => setReportOpen(true)}
                    className="text-xs font-medium text-slate-500 hover:text-rose-600 inline-flex items-center gap-1"
                  >
                    <Flag className="h-3.5 w-3.5" /> Report this listing
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar: Compatibility Breakdown & Company Info */}
          <div className="space-y-6">
            {rec && (
              <div className="card p-6 border-blue-200 bg-gradient-to-b from-blue-50/50 to-white">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700">
                    <Sparkles className="h-4 w-4" /> TF-IDF Match Analysis
                  </span>
                  <span className={`rounded-full border px-3 py-1 text-sm font-extrabold ${getScoreColor(rec.finalScore)}`}>
                    {Math.round(rec.finalScore)}%
                  </span>
                </div>
                <p className="mt-2 text-xs font-semibold text-navy-800">{rec.recommendationCategory}</p>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{rec.explanation}</p>

                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Text Similarity (70%)</span>
                    <span className="font-semibold">{rec.textSimilarityScore}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Education Match (15%)</span>
                    <span className="font-semibold">{rec.educationScore}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Experience Match (10%)</span>
                    <span className="font-semibold">{rec.experienceScore}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Preferences (5%)</span>
                    <span className="font-semibold">{rec.preferenceScore}%</span>
                  </div>
                </div>

                {rec.matchedSkills?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-200/70">
                    <p className="text-xs font-semibold text-emerald-700 mb-1.5 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Matched Skills
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {rec.matchedSkills.map((sk) => (
                        <span key={sk} className="rounded bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[11px] font-medium">
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {rec.missingSkills?.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold text-rose-700 mb-1.5 flex items-center gap-1">
                      <XCircle className="h-3.5 w-3.5" /> Missing Skills
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {rec.missingSkills.map((sk) => (
                        <span key={sk} className="rounded bg-rose-50 text-rose-700 px-2 py-0.5 text-[11px] font-medium">
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="card p-6 space-y-4">
              <h3 className="text-base font-bold text-navy-900">Job Requirements Summary</h3>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Education</span>
                  <span className="font-semibold text-slate-900">{formatLabel(job.required_education)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Experience</span>
                  <span className="font-semibold text-slate-900">
                    {Number(job.required_experience_years) === 0 ? 'Fresher / 0 yrs' : `${job.required_experience_years}+ yrs`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Vacancies</span>
                  <span className="font-semibold text-slate-900">{job.vacancies}</span>
                </div>
              </div>
            </div>

            <div className="card p-6 space-y-3">
              <h3 className="text-base font-bold text-navy-900">About {job.company_name}</h3>
              <p className="text-xs text-slate-500">
                {job.company_industry} • {job.company_size || 'Growing Team'}
              </p>
              {job.company_description && (
                <p className="text-sm text-slate-600 leading-relaxed">{job.company_description}</p>
              )}
              {job.company_website && (
                <a
                  href={job.company_website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-xs font-semibold text-blue-600 hover:underline"
                >
                  Visit Company Website ↗
                </a>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Apply Modal */}
      {applyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 backdrop-blur-sm p-4">
          <div className="card max-w-lg w-full p-6">
            <h3 className="text-lg font-bold text-navy-900">Apply for {job.title}</h3>
            <p className="text-xs text-slate-500 mt-1">{job.company_name}</p>
            <form onSubmit={handleApply} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Select Resume (PDF)</label>
                {resumes.length === 0 ? (
                  <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-lg">
                    No resume uploaded yet. You can upload one in your{' '}
                    <Link to="/student/resumes" className="underline font-semibold">Resume Manager</Link> or apply with a cover letter.
                  </p>
                ) : (
                  <select
                    value={selectedResumeId}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="input-field"
                  >
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.original_filename} {r.is_primary ? '(Primary)' : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Cover Letter / Note</label>
                <textarea
                  rows={4}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Briefly highlight why you're a strong fit for this role..."
                  className="input-field"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setApplyOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 backdrop-blur-sm p-4">
          <div className="card max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-navy-900">Report Job Listing</h3>
            <form onSubmit={handleReport} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
                <input
                  type="text"
                  required
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="e.g., Misleading salary, expired role, spam"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Details</label>
                <textarea
                  rows={3}
                  value={reportDesc}
                  onChange={(e) => setReportDesc(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setReportOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-danger">Submit Report</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
