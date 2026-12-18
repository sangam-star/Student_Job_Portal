import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { Navbar } from '../../components/layout/Navbar';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [devToken, setDevToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSubmitted(true);
      if (res.data.data?.devResetToken) {
        setDevToken(res.data.data.devResetToken);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="card max-w-md w-full p-8">
          <h1 className="text-2xl font-bold text-navy-900">Reset Password</h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter your account email and we will send password reset instructions.
          </p>

          {submitted ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800">
                If an account exists for <strong>{email}</strong>, reset instructions have been issued.
              </div>
              {devToken && (
                <div className="rounded-lg bg-blue-50 border border-blue-200 p-4 text-xs text-blue-900 break-all">
                  <p className="font-semibold mb-1">Local Development Reset Link:</p>
                  <Link to={`/reset-password?token=${devToken}`} className="underline font-medium">
                    Proceed to Reset Password →
                  </Link>
                </div>
              )}
              <Link to="/login" className="btn-secondary w-full">Back to Sign In</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  placeholder="you@university.edu"
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Sending...' : 'Send Reset Instructions'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
