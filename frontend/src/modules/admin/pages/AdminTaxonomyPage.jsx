import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { formatLabel } from '../../../utils/formatters';

export function AdminTaxonomyPage() {
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [skillForm, setSkillForm] = useState({ name: '', category: 'programming' });
  const { showToast } = useToast();

  const load = async () => {
    const [cRes, sRes] = await Promise.all([api.get('/admin/categories'), api.get('/admin/skills')]);
    setCategories(cRes.data.data || []);
    setSkills(sRes.data.data || []);
  };

  useEffect(() => {
    load().catch((err) => showToast(err.message, 'error'));
  }, []);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', catForm);
      showToast('Category added!');
      setCatForm({ name: '', description: '' });
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/skills', skillForm);
      showToast('Skill added!');
      setSkillForm({ name: '', category: 'programming' });
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-6 space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Job Categories ({categories.length})</h2>
        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input type="text" required placeholder="Category name..." value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className="input-field" />
          <button type="submit" className="btn-primary shrink-0"><Plus className="h-4 w-4" /> Add</button>
        </form>
        <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
          {categories.map((c) => (
            <div key={c.id} className="py-2.5 flex items-center justify-between text-sm">
              <span className="font-semibold text-navy-900">{c.name}</span>
              <span className="text-xs text-slate-500">{c.jobs_count} jobs</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-6 space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Skills Master Catalog ({skills.length})</h2>
        <form onSubmit={handleAddSkill} className="flex gap-2">
          <input type="text" required placeholder="Skill name..." value={skillForm.name} onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })} className="input-field" />
          <select value={skillForm.category} onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })} className="input-field w-40">
            <option value="programming">Programming</option>
            <option value="web">Web</option>
            <option value="database">Database</option>
            <option value="cloud_devops">Cloud / DevOps</option>
            <option value="data_ai">Data / AI</option>
            <option value="design">Design</option>
            <option value="soft_skill">Soft Skill</option>
          </select>
          <button type="submit" className="btn-primary shrink-0"><Plus className="h-4 w-4" /> Add</button>
        </form>
        <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
          {skills.map((s) => (
            <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
              <div>
                <span className="font-semibold text-navy-900">{s.name}</span>
                <span className="ml-2 text-xs text-slate-400">{formatLabel(s.category)}</span>
              </div>
              <span className="text-xs text-slate-500">{s.student_count} students • {s.job_count} jobs</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
