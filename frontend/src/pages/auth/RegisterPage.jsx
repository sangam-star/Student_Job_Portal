import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { UserPlus, GraduationCap, Building2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Navbar } from '../../components/layout/Navbar';

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'recruiter' ? 'recruiter' : 'student';
  const [role, setRole] = useState(initialRole);
  const [serverError, setServerError] = useState('');

  const { register: registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    setServerError('');
    try {
      const payload = {
        full_name: data.full_name,
        email: data.email,
        password: data.password,
        role,
        ...(role === 'recruiter' ? { company_name: data.company_name, designation: data.designation } : {}),
      };
      const user = await registerUser(payload);
      showToast('Account created successfully!');
      if (user.role === 'student') {
        navigate('/student/onboarding');
      } else {
        navigate('/recruiter/dashboard');
      }
    } catch (err) {
      setServerError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="card max-w-lg w-full p-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-navy-900">Create Your Account</h1>
            <p className="mt-1 text-sm text-slate-500">Choose your role to get started</p>
          </div>

          {/* Role Toggle (Strictly Student or Recruiter; Admin is seeded securely) */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3.5 text-sm font-semibold transition ${
                role === 'student'
                  ? 'border-blue-600 bg-blue-50 text-navy-900 ring-2 ring-blue-500/20'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <GraduationCap className="h-4 w-4 text-blue-600" />
              Student
            </button>
            <button
              type="button"
              onClick={() => setRole('recruiter')}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3.5 text-sm font-semibold transition ${
                role === 'recruiter'
                  ? 'border-blue-600 bg-blue-50 text-navy-900 ring-2 ring-blue-500/20'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Building2 className="h-4 w-4 text-blue-600" />
              Recruiter
            </button>
          </div>

          {serverError && (
            <div className="mt-4 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                {...register('full_name', { required: 'Full name is required', minLength: { value: 2, message: 'Too short' } })}
                className="input-field"
                placeholder="e.g., Sita Gurung"
              />
              {errors.full_name && <p className="mt-1 text-xs text-rose-600">{errors.full_name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                {...register('email', { required: 'Email is required' })}
                className="input-field"
                placeholder="name@example.com"
              />
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
            </div>

            {role === 'recruiter' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
                  <input
                    type="text"
                    {...register('company_name', { required: 'Company name is required for recruiters' })}
                    className="input-field"
                    placeholder="Acme Tech Pvt. Ltd."
                  />
                  {errors.company_name && <p className="mt-1 text-xs text-rose-600">{errors.company_name.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Designation</label>
                  <input
                    type="text"
                    {...register('designation')}
                    className="input-field"
                    placeholder="HR Manager"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Minimum 8 characters' },
                  pattern: {
                    value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                    message: 'Include uppercase, lowercase, and a number',
                  },
                })}
                className="input-field"
                placeholder="Min 8 chars, upper, lower & number"
              />
              {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
            </div>

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3">
              <UserPlus className="h-4 w-4" />
              {isSubmitting ? 'Creating Account...' : `Register as ${role === 'student' ? 'Student' : 'Recruiter'}`}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-blue-600 hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
