import React, { useEffect, useState } from 'react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { formatDate } from '../../../utils/formatters';
import { SkeletonTable } from '../../../components/ui/Feedback';

export function AdminLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get('/admin/logs?limit=100')
      .then((res) => setLogs(res.data.data || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <SkeletonTable rows={6} />;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-navy-900">System Audit & Activity Logs</h2>
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 font-semibold text-navy-900">{l.action}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{l.actor_name || 'System'} ({l.actor_role || 'sys'})</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{l.entity_type} #{l.entity_id || '—'}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDate(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const [settingsMap, setSettingsMap] = useState({
    auto_approve_jobs: 'false',
    platform_name: 'Smart Student Job Portal',
    support_email: 'support@smartportal.edu',
  });
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    api.get('/admin/settings').then((res) => {
      const rows = res.data.data || [];
      const next = { ...settingsMap };
      for (const r of rows) next[r.setting_key] = r.setting_value;
      setSettingsMap(next);
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', { settings: settingsMap });
      showToast('Platform settings saved!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-xl card p-6 space-y-4">
      <h2 className="text-xl font-bold text-navy-900">Administrative Platform Settings</h2>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Platform Name</label>
        <input
          type="text"
          value={settingsMap.platform_name || ''}
          onChange={(e) => setSettingsMap({ ...settingsMap, platform_name: e.target.value })}
          className="input-field"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Support Email</label>
        <input
          type="email"
          value={settingsMap.support_email || ''}
          onChange={(e) => setSettingsMap({ ...settingsMap, support_email: e.target.value })}
          className="input-field"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Job Approval Mode</label>
        <select
          value={settingsMap.auto_approve_jobs || 'false'}
          onChange={(e) => setSettingsMap({ ...settingsMap, auto_approve_jobs: e.target.value })}
          className="input-field"
        >
          <option value="false">Require Admin Moderation (Recommended)</option>
          <option value="true">Auto-Approve New Jobs</option>
        </select>
      </div>
      <button type="submit" disabled={saving} className="btn-primary">
        {saving ? 'Saving...' : 'Save Platform Settings'}
      </button>
    </form>
  );
}
