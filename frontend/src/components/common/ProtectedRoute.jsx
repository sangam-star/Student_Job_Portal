import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function ProtectedRoute({ children, allowedRoles = [], requireCompletedProfile = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-navy-800 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'admin' ? '/admin/dashboard' : user.role === 'recruiter' ? '/recruiter/dashboard' : '/student/dashboard';
    return <Navigate to={fallback} replace />;
  }

  // Enforce student onboarding redirect if incomplete and trying to access dashboard
  if (
    requireCompletedProfile &&
    user.role === 'student' &&
    user.studentProfile &&
    !user.studentProfile.is_profile_completed &&
    location.pathname !== '/student/onboarding'
  ) {
    return <Navigate to="/student/onboarding" replace />;
  }

  return children;
}
