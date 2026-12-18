import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  CheckCircle2,
  XCircle,
  Calendar,
  ExternalLink,
  Award,
} from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { formatDate, formatLabel, getScoreColor, getStatusBadgeClass } from '../../../utils/formatters';

export function ApplicantDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('shortlisted');
  const [remarks, setRemarks] = useState('');
  const [updating, setUpdating] = useState(false);

  const [interviewOpen, setInterviewOpen] = useState(false);
  const [interviewForm, setInterviewForm] = useState({
    interview_type: 'online',
    scheduled_at: '',
    duration_minutes: 30,
    meeting_link_or_location: '',
    instructions: '',
  });
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/recruiter/applications/${id}`);
      setData(res.data.data);
      setStatus(res.data.data.application.status);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await api.put(`/recruiter/applications/${id}/status`, { status, remarks });
      showToast('Candidate status updated and student notified!');
      setRemarks('');
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await api.post(`/recruiter/applications/${id}/interviews`, interviewForm);
      showToast('Interview scheduled and invitation sent!');
      setInterviewOpen(false);
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleViewResume = async (resumeId) => {
    try {
      const res = await api.get(`/resumes/${resumeId}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      window.open(url, '_blank');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <div className="card p-8 h-96 animate-pulse" />;
  if (!data) return null;

  const { application: app, education, skills, projects, certifications, experiences, interviews } = data;

  return (
    <div className="space-y-6">
      <Link to={`/recruiter/jobs/${app.job_id}/rankings`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900">
        <ArrowLeft className="h-4 w-4" /> Back to Ranked Applicants
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Candidate Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-navy-900">{app.full_name}</h2>
                <p className="text-sm text-slate-600">{app.headline || app.email}</p>
                <p className="text-xs text-slate-500 mt-1">Applied for: <strong>{app.job_title}</strong> • {formatDate(app.applied_at)}</p>
              </div>
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusBadgeClass(app.status)}`}>
                {formatLabel(app.status)}
              </span>
            </div>

            {app.bio && <p className="mt-4 text-sm text-slate-700 leading-relaxed">{app.bio}</p>}

            <div className="mt-5 flex flex-wrap gap-3">
              {app.resume_id && (
                <button onClick={() => handleViewResume(app.resume_id)} className="btn-primary py-2 text-xs">
                  <FileText className="h-4 w-4" /> View Resume ({app.resume_filename})
                </button>
              )}
              {app.github_url && (
                <a href={app.github_url} target="_blank" rel="noreferrer" className="btn-secondary py-2 text-xs">
                  GitHub <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {app.portfolio_url && (
                <a href={app.portfolio_url} target="_blank" rel="noreferrer" className="btn-secondary py-2 text-xs">
                  Portfolio <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {app.cover_letter && (
              <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Cover Letter</h4>
                <p className="text-sm text-slate-700 whitespace-pre-line">{app.cover_letter}</p>
              </div>
            )}
          </div>

          <div className="card p-6 space-y-5">
            <div>
              <h3 className="text-base font-bold text-navy-900 mb-2">Skills ({skills.length})</h3>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <span key={s.name} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    {s.name} ({formatLabel(s.proficiency)})
                  </span>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-base font-bold text-navy-900 mb-2">Education</h3>
              {education.map((ed) => (
                <div key={ed.id} className="text-sm mb-2">
                  <p className="font-semibold text-slate-900">{ed.degree_title} in {ed.field_of_study}</p>
                  <p className="text-xs text-slate-500">{ed.institution} • {ed.start_year}–{ed.is_current ? 'Present' : ed.end_year} {ed.gpa ? `• GPA ${ed.gpa}/${ed.max_gpa}` : ''}</p>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-base font-bold text-navy-900 mb-2">Projects ({projects.length})</h3>
              {projects.map((p) => (
                <div key={p.id} className="mb-3 p-3 rounded-lg bg-slate-50">
                  <p className="font-semibold text-sm text-navy-900">{p.title}</p>
                  <p className="text-xs text-blue-700">{p.technologies_used}</p>
                  <p className="text-xs text-slate-600 mt-1">{p.description}</p>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-base font-bold text-navy-900 mb-2">Experience ({experiences.length})</h3>
                {experiences.length === 0 ? <p className="text-xs text-slate-500">Fresher / No prior experience</p> : experiences.map((ex) => (
                  <div key={ex.id} className="text-xs mb-2">
                    <p className="font-semibold text-slate-900">{ex.job_title} at {ex.company_name}</p>
                    <p className="text-slate-500">{formatDate(ex.start_date)} – {ex.is_current ? 'Present' : formatDate(ex.end_date)}</p>
                  </div>
                ))}
              </div>
              <div>
                <h3 className="text-base font-bold text-navy-900 mb-2">Certifications ({certifications.length})</h3>
                {certifications.length === 0 ? <p className="text-xs text-slate-500">None listed</p> : certifications.map((c) => (
                  <div key={c.id} className="text-xs mb-2">
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    <p className="text-slate-500">{c.issuing_organization}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Algorithmic Score Breakdown & Decision Controls */}
        <div className="space-y-6">
          {app.final_score !== null && (
            <div className="card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-blue-700 flex items-center gap-1">
                  <Award className="h-4 w-4" /> Rank #{app.rank_position}
                </span>
                <span className={`rounded-full border px-3 py-1 text-sm font-extrabold ${getScoreColor(app.final_score)}`}>
                  {Math.round(app.final_score)}%
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                {[
                  { label: 'Skills (40%)', val: app.skills_score },
                  { label: 'Education (20%)', val: app.education_score },
                  { label: 'Experience (15%)', val: app.experience_score },
                  { label: 'Projects (15%)', val: app.project_score },
                  { label: 'Certifications (10%)', val: app.certification_score },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-600">{row.label}</span>
                      <span className="font-bold text-navy-900">{row.val}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-blue-600" style={{ width: `${row.val}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {app.matched_skills?.length > 0 && (
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-xs font-semibold text-emerald-700 mb-1 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Matched Skills
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {app.matched_skills.map((s) => (
                      <span key={s} className="rounded bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[11px]">{s}</span>
                    ))}
                  </div>
                </div>
              )}

              {app.missing_skills?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-rose-700 mb-1 flex items-center gap-1">
                    <XCircle className="h-3.5 w-3.5" /> Missing Skills
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {app.missing_skills.map((s) => (
                      <span key={s} className="rounded bg-rose-50 text-rose-700 px-2 py-0.5 text-[11px]">{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleStatusUpdate} className="card p-6 space-y-4">
            <h3 className="text-base font-bold text-navy-900">Hiring Decision</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Update Application Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field">
                <option value="under_review">Under Review</option>
                <option value="shortlisted">Shortlisted</option>
                <option value="interview_scheduled">Interview Scheduled</option>
                <option value="selected">Selected</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Remarks (Optional)</label>
              <textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Notes for status history..." className="input-field" />
            </div>
            <button type="submit" disabled={updating} className="btn-primary w-full">
              {updating ? 'Updating...' : 'Save Decision'}
            </button>
            <button type="button" onClick={() => setInterviewOpen(true)} className="btn-secondary w-full">
              <Calendar className="h-4 w-4" /> Schedule Interview
            </button>
          </form>

          {interviews.length > 0 && (
            <div className="card p-5 space-y-2">
              <h4 className="text-sm font-bold text-navy-900">Scheduled Interviews</h4>
              {interviews.map((iv) => (
                <div key={iv.id} className="text-xs bg-purple-50 border border-purple-200 rounded-lg p-3">
                  <p className="font-bold text-purple-900">{formatLabel(iv.interview_type)} • {new Date(iv.scheduled_at).toLocaleString()}</p>
                  <p className="text-purple-800 mt-1">{iv.meeting_link_or_location}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {interviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 backdrop-blur-sm p-4">
          <div className="card max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-navy-900">Schedule Interview</h3>
            <form onSubmit={handleScheduleInterview} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Interview Type</label>
                <select value={interviewForm.interview_type} onChange={(e) => setInterviewForm({ ...interviewForm, interview_type: e.target.value })} className="input-field">
                  <option value="online">Online Video Call</option>
                  <option value="in_person">In-Person</option>
                  <option value="phone">Phone Screening</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date & Time *</label>
                <input type="datetime-local" required value={interviewForm.scheduled_at} onChange={(e) => setInterviewForm({ ...interviewForm, scheduled_at: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Meeting Link or Office Address *</label>
                <input type="text" required value={interviewForm.meeting_link_or_location} onChange={(e) => setInterviewForm({ ...interviewForm, meeting_link_or_location: e.target.value })} placeholder="https://meet.google.com/..." className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Instructions</label>
                <textarea rows={2} value={interviewForm.instructions} onChange={(e) => setInterviewForm({ ...interviewForm, instructions: e.target.value })} className="input-field" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setInterviewOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={updating} className="btn-primary">Confirm Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
