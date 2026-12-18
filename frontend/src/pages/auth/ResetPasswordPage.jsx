import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Navbar } from '../../components/layout/Navbar';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';
  const [token, setToken] = useState(tokenFromUrl);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      showToast('Password updated! Please sign in.');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="card max-w-md w-full p-8">
          <h1 className="text-2xl font-bold text-navy-900">Set New Password</h1>
          {error && (
            <div className="mt-4 rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>
          )}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {!tokenFromUrl && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reset Token</label>
                <input type="text" required value={token} onChange={(e) => setToken(e.target.value)} className="input-field" />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="Min 8 chars, upper, lower & number"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Updating...' : 'Reset Password'}
            </button>
            <Link to="/login" className="block text-center text-sm text-slate-600 hover:underline">
              Back to Sign In
            </Link>
          </form>
        </div>
      </div>
    </div>
  );
}
