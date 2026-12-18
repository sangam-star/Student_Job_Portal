import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, Menu, X, LogOut, LayoutDashboard, ChevronDown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'recruiter'
      ? '/recruiter/dashboard'
      : user?.studentProfile && !user.studentProfile.is_profile_completed
      ? '/student/onboarding'
      : '/student/dashboard';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-800 text-white shadow-sm">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display text-lg font-bold text-navy-900">SmartPortal</span>
            <span className="hidden sm:inline-block ml-1.5 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-700">
              Campus Jobs
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <Link to="/jobs" className="hover:text-navy-800 transition">Browse Jobs</Link>
          <a href="/#how-it-works" className="hover:text-navy-800 transition">How It Works</a>
          <a href="/#categories" className="hover:text-navy-800 transition">Categories</a>
          <a href="/#for-recruiters" className="hover:text-navy-800 transition">For Recruiters</a>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link to={dashboardPath} className="btn-primary py-2">
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <button onClick={handleLogout} className="btn-secondary py-2">
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary py-2">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary py-2">
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <Link to="/jobs" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
            Browse Jobs
          </Link>
          <a href="/#how-it-works" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
            How It Works
          </a>
          <a href="/#categories" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
            Categories
          </a>
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            {user ? (
              <>
                <Link to={dashboardPath} onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                  Dashboard
                </Link>
                <button onClick={handleLogout} className="btn-secondary w-full">
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary w-full">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
