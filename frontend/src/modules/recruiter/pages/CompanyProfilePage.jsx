import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Clock } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';

export function CompanyProfilePage() {
  const [form, setForm] = useState({
    name: '',
    industry: 'Information Technology',
    website: '',
    size_range: '11-50 employees',
    founded_year: '',
    headquarters: '',
    description: '',
    designation: '',
    phone: '',
    bio: '',
  });
  const [verificationStatus, setVerificationStatus] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get('/recruiter/company')
      .then((res) => {
        const d = res.data.data;
        setVerificationStatus(d.company_verification_status || 'pending');
        setForm({
          name: d.company_name || '',
          industry: d.company_industry || 'Information Technology',
          website: d.company_website || '',
          size_range: d.company_size_range || '11-50 employees',
          founded_year: d.company_founded_year || '',
          headquarters: d.company_headquarters || '',
          description: d.company_description || '',
          designation: d.designation || '',
          phone: d.phone || '',
          bio: d.bio || '',
        });
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/recruiter/company', {
        ...form,
        founded_year: form.founded_year ? Number(form.founded_year) : null,
      });
      showToast('Company profile saved successfully!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="card p-8 h-72 animate-pulse" />;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="card p-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-navy-800 text-white">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-navy-900">Company & Recruiter Profile</h2>
            <p className="text-xs text-slate-500">Keep company info accurate so students trust your listings.</p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${
            verificationStatus === 'verified'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}
        >
          {verificationStatus === 'verified' ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
          Company {verificationStatus}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Company Name *</label>
            <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Industry *</label>
            <input type="text" required value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Website</label>
            <input type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://company.com" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Headquarters</label>
            <input type="text" value={form.headquarters} onChange={(e) => setForm({ ...form, headquarters: e.target.value })} placeholder="Kathmandu, Nepal" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Company Size</label>
            <select value={form.size_range} onChange={(e) => setForm({ ...form, size_range: e.target.value })} className="input-field">
              <option value="1-10 employees">1-10 employees</option>
              <option value="11-50 employees">11-50 employees</option>
              <option value="51-200 employees">51-200 employees</option>
              <option value="201-500 employees">201-500 employees</option>
              <option value="500+ employees">500+ employees</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Founded Year</label>
            <input type="number" value={form.founded_year} onChange={(e) => setForm({ ...form, founded_year: e.target.value })} placeholder="2019" className="input-field" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Company Description</label>
          <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 pt-3 border-t border-slate-100">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Your Designation</label>
            <input type="text" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contact Phone</label>
            <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : 'Save Company Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
