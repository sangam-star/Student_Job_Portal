import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';

export function JobFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [skillsCatalog, setSkillsCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category_id: '',
    description: '',
    responsibilities: '',
    required_education: 'bachelor',
    required_experience_years: 0,
    job_type: 'internship',
    work_mode: 'hybrid',
    location: 'Kathmandu, Nepal',
    salary_min: '',
    salary_max: '',
    salary_currency: 'NPR',
    vacancies: 1,
    application_deadline: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    status: 'pending_approval',
    required_skills: [],
    preferred_skills: [],
  });

  useEffect(() => {
    Promise.all([
      api.get('/jobs/categories'),
      api.get('/jobs/skills'),
      isEdit ? api.get(`/recruiter/jobs/${id}`) : Promise.resolve(null),
    ])
      .then(([catRes, skillRes, jobRes]) => {
        const cats = catRes.data.data || [];
        setCategories(cats);
        setSkillsCatalog(skillRes.data.data || []);

        if (jobRes) {
          const j = jobRes.data.data;
          setForm({
            title: j.title,
            category_id: String(j.category_id),
            description: j.description,
            responsibilities: j.responsibilities || '',
            required_education: j.required_education,
            required_experience_years: Number(j.required_experience_years),
            job_type: j.job_type,
            work_mode: j.work_mode,
            location: j.location,
            salary_min: j.salary_min ?? '',
            salary_max: j.salary_max ?? '',
            salary_currency: j.salary_currency || 'NPR',
            vacancies: j.vacancies,
            application_deadline: new Date(j.application_deadline).toISOString().slice(0, 10),
            status: j.status === 'published' ? 'pending_approval' : j.status,
            required_skills: (j.skills || []).filter((s) => s.requirement_type === 'required').map((s) => s.id),
            preferred_skills: (j.skills || []).filter((s) => s.requirement_type === 'preferred').map((s) => s.id),
          });
        } else if (cats.length) {
          setForm((prev) => ({ ...prev, category_id: String(cats[0].id) }));
        }
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id]);

  const toggleSkill = (field, skillId) => {
    setForm((prev) => {
      const current = prev[field];
      const otherField = field === 'required_skills' ? 'preferred_skills' : 'required_skills';
      const exists = current.includes(skillId);
      return {
        ...prev,
        [field]: exists ? current.filter((x) => x !== skillId) : [...current, skillId],
        [otherField]: prev[otherField].filter((x) => x !== skillId),
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        category_id: Number(form.category_id),
        required_experience_years: Number(form.required_experience_years),
        vacancies: Number(form.vacancies),
        salary_min: form.salary_min === '' ? null : Number(form.salary_min),
        salary_max: form.salary_max === '' ? null : Number(form.salary_max),
      };
      if (isEdit) {
        await api.put(`/recruiter/jobs/${id}`, payload);
        showToast('Job updated successfully!');
      } else {
        await api.post('/recruiter/jobs', payload);
        showToast('Job vacancy submitted successfully!');
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="card p-8 h-80 animate-pulse" />;

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl card p-6 sm:p-8 space-y-5">
      <h2 className="text-xl font-bold text-navy-900">{isEdit ? 'Edit Job Posting' : 'Publish New Job Vacancy'}</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Job Title *</label>
          <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Junior Full-Stack Developer Intern" className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Category *</label>
          <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input-field">
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Job Type *</label>
          <select value={form.job_type} onChange={(e) => setForm({ ...form, job_type: e.target.value })} className="input-field">
            <option value="internship">Internship</option>
            <option value="full_time">Full Time</option>
            <option value="part_time">Part Time</option>
            <option value="contract">Contract</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Work Mode *</label>
          <select value={form.work_mode} onChange={(e) => setForm({ ...form, work_mode: e.target.value })} className="input-field">
            <option value="onsite">On-site</option>
            <option value="hybrid">Hybrid</option>
            <option value="remote">Remote</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Location *</label>
          <input type="text" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Application Deadline *</label>
          <input type="date" required value={form.application_deadline} onChange={(e) => setForm({ ...form, application_deadline: e.target.value })} className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Required Education</label>
          <select value={form.required_education} onChange={(e) => setForm({ ...form, required_education: e.target.value })} className="input-field">
            <option value="any">Any</option>
            <option value="high_school">High School</option>
            <option value="diploma">Diploma</option>
            <option value="bachelor">Bachelor</option>
            <option value="master">Master</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Required Experience (Years)</label>
          <input type="number" step="0.5" min="0" value={form.required_experience_years} onChange={(e) => setForm({ ...form, required_experience_years: e.target.value })} className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Min Salary ({form.salary_currency})</label>
          <input type="number" min="0" value={form.salary_min} onChange={(e) => setForm({ ...form, salary_min: e.target.value })} className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Max Salary ({form.salary_currency})</label>
          <input type="number" min="0" value={form.salary_max} onChange={(e) => setForm({ ...form, salary_max: e.target.value })} className="input-field" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Job Description *</label>
        <textarea rows={4} required minLength={20} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Responsibilities</label>
        <textarea rows={3} value={form.responsibilities} onChange={(e) => setForm({ ...form, responsibilities: e.target.value })} className="input-field" />
      </div>

      {/* Required Skills */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Required Skills (Click to toggle)</label>
        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-3 rounded-xl border border-slate-200 bg-slate-50">
          {skillsCatalog.map((sk) => {
            const active = form.required_skills.includes(sk.id);
            return (
              <button
                key={sk.id}
                type="button"
                onClick={() => toggleSkill('required_skills', sk.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active ? 'bg-navy-800 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {sk.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Preferred Skills */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Preferred Skills (Optional bonus)</label>
        <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-3 rounded-xl border border-slate-200 bg-slate-50">
          {skillsCatalog.map((sk) => {
            const active = form.preferred_skills.includes(sk.id);
            return (
              <button
                key={sk.id}
                type="button"
                onClick={() => toggleSkill('preferred_skills', sk.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {sk.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
        <button type="button" onClick={() => navigate('/recruiter/jobs')} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : isEdit ? 'Update Job' : 'Submit Job for Approval'}
        </button>
      </div>
    </form>
  );
}
