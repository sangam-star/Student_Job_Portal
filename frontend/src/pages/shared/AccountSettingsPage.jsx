import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export function AccountSettingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      showToast('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="card p-6">
        <h2 className="text-lg font-bold text-navy-900">Account Information</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <span className="text-slate-500">Full Name</span>
            <p className="font-semibold text-slate-900 mt-0.5">{user?.full_name}</p>
          </div>
          <div>
            <span className="text-slate-500">Email</span>
            <p className="font-semibold text-slate-900 mt-0.5">{user?.email}</p>
          </div>
          <div>
            <span className="text-slate-500">Account Role</span>
            <p className="font-semibold text-slate-900 uppercase mt-0.5">{user?.role}</p>
          </div>
          <div>
            <span className="text-slate-500">Status</span>
            <p className="font-semibold text-emerald-700 uppercase mt-0.5">{user?.status}</p>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-bold text-navy-900">Change Password</h2>
        <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 8 chars, upper, lower & number"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
