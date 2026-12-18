import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  User,
  GraduationCap,
  Code2,
  FolderGit2,
  Briefcase,
  FileText,
  Sparkles,
  Trash2,
  Plus,
  Upload,
} from 'lucide-react';
import api from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { formatDate, formatLabel } from '../../../utils/formatters';

const STEPS = [
  { id: 1, title: 'Personal Info', icon: User },
  { id: 2, title: 'Education', icon: GraduationCap },
  { id: 3, title: 'Skills', icon: Code2 },
  { id: 4, title: 'Projects & Certs', icon: FolderGit2 },
  { id: 5, title: 'Experience', icon: Briefcase },
  { id: 6, title: 'Resume & Links', icon: FileText },
  { id: 7, title: 'Review & Finish', icon: Sparkles },
];

export function ProfileWizardPage({ onboardingMode = false }) {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeStep, setActiveStep] = useState(1);
  const [profileData, setProfileData] = useState(null);
  const [skillsCatalog, setSkillsCatalog] = useState([]);

  // Step 1 form state
  const [personalForm, setPersonalForm] = useState({
    full_name: '',
    phone: '',
    city: '',
    country: 'Nepal',
    headline: '',
    bio: '',
    preferred_job_type: 'any',
    preferred_work_mode: 'any',
    preferred_location: '',
    preferred_categories: '',
  });

  // Step 2 Education form
  const [eduForm, setEduForm] = useState({
    degree_level: 'bachelor',
    degree_title: '',
    field_of_study: '',
    institution: '',
    start_year: new Date().getFullYear() - 2,
    end_year: new Date().getFullYear() + 1,
    is_current: true,
    gpa: '',
    max_gpa: 4.0,
  });

  // Step 3 Skill form
  const [skillForm, setSkillForm] = useState({ skill_id: '', skill_name: '', proficiency: 'intermediate', years_of_experience: 1 });

  // Step 4 Project & Cert forms
  const [projForm, setProjForm] = useState({ title: '', role: '', description: '', technologies_used: '', repo_url: '', project_url: '' });
  const [certForm, setCertForm] = useState({ name: '', issuing_organization: '', issue_date: '', credential_url: '' });

  // Step 5 Experience form
  const [expForm, setExpForm] = useState({ job_title: '', company_name: '', employment_type: 'internship', location: '', start_date: '', end_date: '', is_current: false, description: '' });

  // Step 6 Links form
  const [linksForm, setLinksForm] = useState({ github_url: '', portfolio_url: '', linkedin_url: '' });
  const [resumeFile, setResumeFile] = useState(null);

  const loadProfile = async (autoAdvance = false) => {
    try {
      const [profRes, skillsRes] = await Promise.all([
        api.get('/student/profile'),
        api.get('/jobs/skills'),
      ]);
      const data = profRes.data.data;
      setProfileData(data);
      setSkillsCatalog(skillsRes.data.data || []);

      const p = data.profile;
      setPersonalForm({
        full_name: p.full_name || '',
        phone: p.phone || '',
        city: p.city || '',
        country: p.country || 'Nepal',
        headline: p.headline || '',
        bio: p.bio || '',
        preferred_job_type: p.preferred_job_type || 'any',
        preferred_work_mode: p.preferred_work_mode || 'any',
        preferred_location: p.preferred_location || '',
        preferred_categories: p.preferred_categories || '',
      });
      setLinksForm({
        github_url: p.github_url || '',
        portfolio_url: p.portfolio_url || '',
        linkedin_url: p.linkedin_url || '',
      });

      if (autoAdvance) {
        if (onboardingMode && data.completion.is_profile_completed) {
          navigate('/student/dashboard', { replace: true });
          return;
        }
        setActiveStep(data.completion.current_wizard_step || 1);
      }
      await refreshUser();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile(true);
  }, []);

  const syncCompletionRedirect = (completion) => {
    if (!completion) return;
    if (completion.current_wizard_step && completion.current_wizard_step !== activeStep) {
      setActiveStep(completion.current_wizard_step);
    } else if (activeStep < 7) {
      setActiveStep(activeStep + 1);
    }
  };

  const handleSavePersonal = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/student/profile', personalForm);
      showToast('Personal information saved.');
      setProfileData(res.data.data);
      await refreshUser();
      syncCompletionRedirect(res.data.data.completion);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddEducation = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/student/education', eduForm);
      showToast('Education added.');
      setEduForm({ ...eduForm, degree_title: '', field_of_study: '', institution: '', gpa: '' });
      await loadProfile(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEducation = async (id) => {
    try {
      await api.delete(`/student/education/${id}`);
      showToast('Education removed.');
      await loadProfile(false);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        proficiency: skillForm.proficiency,
        years_of_experience: Number(skillForm.years_of_experience),
        ...(skillForm.skill_id ? { skill_id: Number(skillForm.skill_id) } : { skill_name: skillForm.skill_name }),
      };
      await api.post('/student/skills', payload);
      showToast('Skill added.');
      setSkillForm({ skill_id: '', skill_name: '', proficiency: 'intermediate', years_of_experience: 1 });
      await loadProfile(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSkill = async (id) => {
    try {
      await api.delete(`/student/skills/${id}`);
      await loadProfile(false);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddProject = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/student/projects', projForm);
      showToast('Project added.');
      setProjForm({ title: '', role: '', description: '', technologies_used: '', repo_url: '', project_url: '' });
      await loadProfile(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (id) => {
    await api.delete(`/student/projects/${id}`);
    await loadProfile(false);
  };

  const handleAddCert = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/student/certifications', certForm);
      showToast('Certification added.');
      setCertForm({ name: '', issuing_organization: '', issue_date: '', credential_url: '' });
      await loadProfile(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCert = async (id) => {
    await api.delete(`/student/certifications/${id}`);
    await loadProfile(false);
  };

  const handleAddExperience = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/student/experience', expForm);
      showToast('Experience added.');
      setExpForm({ job_title: '', company_name: '', employment_type: 'internship', location: '', start_date: '', end_date: '', is_current: false, description: '' });
      await loadProfile(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExperience = async (id) => {
    await api.delete(`/student/experience/${id}`);
    await loadProfile(false);
  };

  const handleSkipExperience = async () => {
    setSaving(true);
    try {
      const res = await api.post('/student/experience/skip');
      await loadProfile(false);
      syncCompletionRedirect(res.data.data.completion);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadResume = async (e) => {
    e.preventDefault();
    if (!resumeFile) return showToast('Please choose a PDF file first.', 'error');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('resume', resumeFile);
      await api.post('/student/resume', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      showToast('Resume uploaded!');
      setResumeFile(null);
      await loadProfile(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLinks = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/student/profile', linksForm);
      showToast('Portfolio links saved.');
      setProfileData(res.data.data);
      syncCompletionRedirect(res.data.data.completion);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleFinishWizard = async () => {
    setSaving(true);
    try {
      await api.post('/student/profile/complete');
      await refreshUser();
      showToast('Profile completed! Welcome to your dashboard.');
      navigate('/student/dashboard');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !profileData) {
    return <div className="card p-10 h-80 animate-pulse" />;
  }

  const { completion, education, skills, projects, certifications, experiences, resumes } = profileData;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Progress Header */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-navy-900">
              {onboardingMode ? 'Complete Your Student Profile' : 'My Academic & Career Profile'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Each step saves directly to MySQL and updates your TF-IDF recommendation vectors.
            </p>
          </div>
          <div className="text-right">
            <span className="text-sm font-bold text-navy-800">{completion.percentage}% Complete</span>
            <div className="mt-1 h-2 w-40 rounded-full bg-slate-200 overflow-hidden">
              <div className="h-full bg-blue-600 transition-all" style={{ width: `${completion.percentage}%` }} />
            </div>
          </div>
        </div>

        {/* Stepper */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {STEPS.map((st) => {
            const Icon = st.icon;
            const done = completion.steps?.[st.id];
            const isActive = activeStep === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveStep(st.id)}
                className={`flex flex-col items-center p-2.5 rounded-xl border text-center transition ${
                  isActive
                    ? 'border-blue-600 bg-blue-50 text-navy-900 shadow-sm'
                    : done
                    ? 'border-emerald-200 bg-emerald-50/50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-1">
                  {done ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Icon className="h-4 w-4" />}
                  <span className="text-[11px] font-bold">Step {st.id}</span>
                </div>
                <span className="mt-1 text-[11px] font-medium leading-tight">{st.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1: Personal Info */}
      {activeStep === 1 && (
        <form onSubmit={handleSavePersonal} className="card p-6 space-y-4">
          <h3 className="text-lg font-bold text-navy-900">Step 1: Personal Information & Preferences</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
              <input type="text" required value={personalForm.full_name} onChange={(e) => setPersonalForm({ ...personalForm, full_name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number *</label>
              <input type="text" required value={personalForm.phone} onChange={(e) => setPersonalForm({ ...personalForm, phone: e.target.value })} placeholder="+977-98XXXXXXXX" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">City *</label>
              <input type="text" required value={personalForm.city} onChange={(e) => setPersonalForm({ ...personalForm, city: e.target.value })} placeholder="Kathmandu" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Country</label>
              <input type="text" value={personalForm.country} onChange={(e) => setPersonalForm({ ...personalForm, country: e.target.value })} className="input-field" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Professional Headline *</label>
            <input type="text" required value={personalForm.headline} onChange={(e) => setPersonalForm({ ...personalForm, headline: e.target.value })} placeholder="e.g., BCA Student | Full-Stack React & Node.js Developer" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Career Summary / Bio *</label>
            <textarea rows={3} required minLength={10} value={personalForm.bio} onChange={(e) => setPersonalForm({ ...personalForm, bio: e.target.value })} placeholder="Describe your academic focus, interests, and career goals..." className="input-field" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Preferred Job Type</label>
              <select value={personalForm.preferred_job_type} onChange={(e) => setPersonalForm({ ...personalForm, preferred_job_type: e.target.value })} className="input-field">
                <option value="any">Any</option>
                <option value="internship">Internship</option>
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Preferred Work Mode</label>
              <select value={personalForm.preferred_work_mode} onChange={(e) => setPersonalForm({ ...personalForm, preferred_work_mode: e.target.value })} className="input-field">
                <option value="any">Any</option>
                <option value="onsite">On-site</option>
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Preferred Location</label>
              <input type="text" value={personalForm.preferred_location} onChange={(e) => setPersonalForm({ ...personalForm, preferred_location: e.target.value })} placeholder="Kathmandu / Remote" className="input-field" />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save & Continue →'}
            </button>
          </div>
        </form>
      )}

      {/* Step 2: Education */}
      {activeStep === 2 && (
        <div className="card p-6 space-y-6">
          <h3 className="text-lg font-bold text-navy-900">Step 2: Education Details</h3>
          {education.length > 0 && (
            <div className="space-y-3">
              {education.map((ed) => (
                <div key={ed.id} className="flex items-start justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <div>
                    <p className="font-bold text-navy-900 text-sm">{ed.degree_title} in {ed.field_of_study}</p>
                    <p className="text-xs text-slate-600">{ed.institution} • {ed.start_year} – {ed.is_current ? 'Present' : ed.end_year}</p>
                    {ed.gpa && <p className="text-xs text-slate-500 mt-1">GPA: {ed.gpa} / {ed.max_gpa}</p>}
                  </div>
                  <button onClick={() => handleDeleteEducation(ed.id)} className="text-rose-600 hover:text-rose-700 p-1">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddEducation} className="space-y-4 border-t border-slate-100 pt-5">
            <h4 className="text-sm font-bold text-slate-800">Add Education Record</h4>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Degree Level</label>
                <select value={eduForm.degree_level} onChange={(e) => setEduForm({ ...eduForm, degree_level: e.target.value })} className="input-field">
                  <option value="high_school">High School</option>
                  <option value="diploma">Diploma</option>
                  <option value="bachelor">Bachelor</option>
                  <option value="master">Master</option>
                  <option value="phd">PhD</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Degree Title *</label>
                <input type="text" required value={eduForm.degree_title} onChange={(e) => setEduForm({ ...eduForm, degree_title: e.target.value })} placeholder="e.g., Bachelor of Computer Application (BCA)" className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Field of Study *</label>
                <input type="text" required value={eduForm.field_of_study} onChange={(e) => setEduForm({ ...eduForm, field_of_study: e.target.value })} placeholder="Computer Science / IT" className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Institution *</label>
                <input type="text" required value={eduForm.institution} onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })} placeholder="Tribhuvan University" className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Start Year *</label>
                <input type="number" required value={eduForm.start_year} onChange={(e) => setEduForm({ ...eduForm, start_year: Number(e.target.value) })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">GPA (Optional)</label>
                <input type="number" step="0.01" value={eduForm.gpa} onChange={(e) => setEduForm({ ...eduForm, gpa: e.target.value })} placeholder="3.65" className="input-field" />
              </div>
            </div>
            <div className="flex justify-between items-center pt-2">
              <button type="submit" disabled={saving} className="btn-secondary">
                <Plus className="h-4 w-4" /> Add Education
              </button>
              {education.length > 0 && (
                <button type="button" onClick={() => setActiveStep(3)} className="btn-primary">
                  Continue to Skills →
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Step 3: Skills */}
      {activeStep === 3 && (
        <div className="card p-6 space-y-6">
          <h3 className="text-lg font-bold text-navy-900">Step 3: Technical & Soft Skills</h3>
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-2 rounded-full bg-navy-800 text-white px-3.5 py-1.5 text-xs font-semibold">
                {s.name} • {formatLabel(s.proficiency)}
                <button onClick={() => handleDeleteSkill(s.id)} className="text-slate-300 hover:text-white">×</button>
              </span>
            ))}
          </div>

          <form onSubmit={handleAddSkill} className="grid gap-3 sm:grid-cols-4 items-end border-t border-slate-100 pt-5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Select Skill from Catalog</label>
              <select
                value={skillForm.skill_id}
                onChange={(e) => setSkillForm({ ...skillForm, skill_id: e.target.value, skill_name: '' })}
                className="input-field"
              >
                <option value="">-- Choose skill (or type custom below) --</option>
                {skillsCatalog.map((sk) => (
                  <option key={sk.id} value={sk.id}>{sk.name} ({formatLabel(sk.category)})</option>
                ))}
              </select>
              {!skillForm.skill_id && (
                <input
                  type="text"
                  value={skillForm.skill_name}
                  onChange={(e) => setSkillForm({ ...skillForm, skill_name: e.target.value })}
                  placeholder="Or enter a new skill name (e.g., Next.js)"
                  className="input-field mt-2"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Proficiency</label>
              <select value={skillForm.proficiency} onChange={(e) => setSkillForm({ ...skillForm, proficiency: e.target.value })} className="input-field">
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="expert">Expert</option>
              </select>
            </div>
            <button type="submit" disabled={saving || (!skillForm.skill_id && !skillForm.skill_name)} className="btn-secondary">
              <Plus className="h-4 w-4" /> Add Skill
            </button>
          </form>

          {skills.length > 0 && (
            <div className="flex justify-end">
              <button type="button" onClick={() => setActiveStep(4)} className="btn-primary">
                Continue to Projects & Certs →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Step 4: Projects & Certifications */}
      {activeStep === 4 && (
        <div className="space-y-6">
          <div className="card p-6 space-y-4">
            <h3 className="text-lg font-bold text-navy-900">Step 4: Academic & Personal Projects</h3>
            {projects.map((p) => (
              <div key={p.id} className="flex items-start justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <p className="font-bold text-sm text-navy-900">{p.title}</p>
                  <p className="text-xs text-blue-700 font-medium">{p.technologies_used}</p>
                  <p className="text-xs text-slate-600 mt-1">{p.description}</p>
                </div>
                <button onClick={() => handleDeleteProject(p.id)} className="text-rose-600 p-1"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            <form onSubmit={handleAddProject} className="grid gap-3 sm:grid-cols-2 border-t border-slate-100 pt-4">
              <input type="text" required placeholder="Project Title *" value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} className="input-field" />
              <input type="text" required placeholder="Technologies (e.g., React, Node.js, MySQL) *" value={projForm.technologies_used} onChange={(e) => setProjForm({ ...projForm, technologies_used: e.target.value })} className="input-field" />
              <textarea rows={2} required minLength={10} placeholder="Project Description *" value={projForm.description} onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} className="input-field sm:col-span-2" />
              <input type="url" placeholder="GitHub Repo URL (optional)" value={projForm.repo_url} onChange={(e) => setProjForm({ ...projForm, repo_url: e.target.value })} className="input-field" />
              <button type="submit" disabled={saving} className="btn-secondary">
                <Plus className="h-4 w-4" /> Add Project
              </button>
            </form>
          </div>

          <div className="card p-6 space-y-4">
            <h3 className="text-lg font-bold text-navy-900">Certifications</h3>
            {certifications.map((c) => (
              <div key={c.id} className="flex items-start justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <p className="font-bold text-sm text-navy-900">{c.name}</p>
                  <p className="text-xs text-slate-600">{c.issuing_organization} {c.issue_date ? `• ${formatDate(c.issue_date)}` : ''}</p>
                </div>
                <button onClick={() => handleDeleteCert(c.id)} className="text-rose-600 p-1"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            <form onSubmit={handleAddCert} className="grid gap-3 sm:grid-cols-3 border-t border-slate-100 pt-4">
              <input type="text" required placeholder="Certification Name *" value={certForm.name} onChange={(e) => setCertForm({ ...certForm, name: e.target.value })} className="input-field" />
              <input type="text" required placeholder="Issuing Organization *" value={certForm.issuing_organization} onChange={(e) => setCertForm({ ...certForm, issuing_organization: e.target.value })} className="input-field" />
              <button type="submit" disabled={saving} className="btn-secondary">
                <Plus className="h-4 w-4" /> Add Certification
              </button>
            </form>
            {(projects.length > 0 || certifications.length > 0) && (
              <div className="flex justify-end pt-2">
                <button type="button" onClick={() => setActiveStep(5)} className="btn-primary">
                  Continue to Experience →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 5: Experience */}
      {activeStep === 5 && (
        <div className="card p-6 space-y-5">
          <h3 className="text-lg font-bold text-navy-900">Step 5: Internships & Work Experience</h3>
          {experiences.map((ex) => (
            <div key={ex.id} className="flex items-start justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <p className="font-bold text-sm text-navy-900">{ex.job_title} at {ex.company_name}</p>
                <p className="text-xs text-slate-600">{formatLabel(ex.employment_type)} • {formatDate(ex.start_date)} – {ex.is_current ? 'Present' : formatDate(ex.end_date)}</p>
              </div>
              <button onClick={() => handleDeleteExperience(ex.id)} className="text-rose-600 p-1"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
          <form onSubmit={handleAddExperience} className="grid gap-3 sm:grid-cols-2 border-t border-slate-100 pt-4">
            <input type="text" required placeholder="Role / Title *" value={expForm.job_title} onChange={(e) => setExpForm({ ...expForm, job_title: e.target.value })} className="input-field" />
            <input type="text" required placeholder="Company Name *" value={expForm.company_name} onChange={(e) => setExpForm({ ...expForm, company_name: e.target.value })} className="input-field" />
            <select value={expForm.employment_type} onChange={(e) => setExpForm({ ...expForm, employment_type: e.target.value })} className="input-field">
              <option value="internship">Internship</option>
              <option value="part_time">Part Time</option>
              <option value="full_time">Full Time</option>
              <option value="freelance">Freelance</option>
            </select>
            <input type="date" required value={expForm.start_date} onChange={(e) => setExpForm({ ...expForm, start_date: e.target.value })} className="input-field" />
            <textarea rows={2} placeholder="Key responsibilities or achievements" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className="input-field sm:col-span-2" />
            <div className="sm:col-span-2 flex flex-wrap justify-between gap-2">
              <button type="submit" disabled={saving} className="btn-secondary">
                <Plus className="h-4 w-4" /> Add Experience
              </button>
              <button type="button" onClick={handleSkipExperience} disabled={saving} className="btn-primary">
                {experiences.length > 0 ? 'Save & Continue →' : 'Skip (Fresher) & Continue →'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Step 6: Resume & Portfolio */}
      {activeStep === 6 && (
        <div className="space-y-6">
          <div className="card p-6 space-y-4">
            <h3 className="text-lg font-bold text-navy-900">Step 6: Upload Resume (PDF)</h3>
            {resumes.map((r) => (
              <div key={r.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-sm font-bold text-navy-900">{r.original_filename}</p>
                  <p className="text-xs text-slate-500">{Math.round(r.file_size_bytes / 1024)} KB • {r.is_primary ? 'Primary Resume' : 'Secondary'}</p>
                </div>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">Uploaded</span>
              </div>
            ))}
            <form onSubmit={handleUploadResume} className="flex flex-col sm:flex-row gap-3 items-center pt-2">
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                className="input-field"
              />
              <button type="submit" disabled={saving || !resumeFile} className="btn-primary shrink-0">
                <Upload className="h-4 w-4" /> Upload PDF
              </button>
            </form>
          </div>

          <form onSubmit={handleSaveLinks} className="card p-6 space-y-4">
            <h3 className="text-lg font-bold text-navy-900">Portfolio, GitHub & LinkedIn Links</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <input type="url" placeholder="https://github.com/username" value={linksForm.github_url} onChange={(e) => setLinksForm({ ...linksForm, github_url: e.target.value })} className="input-field" />
              <input type="url" placeholder="https://yourportfolio.dev" value={linksForm.portfolio_url} onChange={(e) => setLinksForm({ ...linksForm, portfolio_url: e.target.value })} className="input-field" />
              <input type="url" placeholder="https://linkedin.com/in/username" value={linksForm.linkedin_url} onChange={(e) => setLinksForm({ ...linksForm, linkedin_url: e.target.value })} className="input-field" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="submit" disabled={saving} className="btn-primary">
                Save Links & Review →
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Step 7: Review & Finish */}
      {activeStep === 7 && (
        <div className="card p-6 space-y-5">
          <h3 className="text-lg font-bold text-navy-900">Step 7: Profile Review & Completion</h3>
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div className="p-4 rounded-xl bg-slate-50">
              <p className="text-xs text-slate-500">Education Records</p>
              <p className="text-lg font-bold text-navy-900 mt-1">{education.length}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50">
              <p className="text-xs text-slate-500">Skills Added</p>
              <p className="text-lg font-bold text-navy-900 mt-1">{skills.length}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50">
              <p className="text-xs text-slate-500">Projects / Certs / Resumes</p>
              <p className="text-lg font-bold text-navy-900 mt-1">{projects.length} / {certifications.length} / {resumes.length}</p>
            </div>
          </div>

          <div className="flex flex-wrap justify-between items-center gap-3 pt-4 border-t border-slate-100">
            <p className="text-sm text-slate-600">
              Your profile is <strong>{completion.percentage}%</strong> complete. Ready to view personalized recommendations?
            </p>
            <button onClick={handleFinishWizard} disabled={saving} className="btn-primary px-6 py-3">
              <Sparkles className="h-4 w-4" />
              {saving ? 'Completing...' : 'Complete Profile & Go to Dashboard'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
