import React from 'react';
import {
  LayoutDashboard,
  Building2,
  PlusCircle,
  Briefcase,
  Calendar,
  BarChart3,
  Bell,
  Settings,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';

const recruiterNav = [
  { to: '/recruiter/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/recruiter/company', label: 'Company Profile', icon: Building2 },
  { to: '/recruiter/jobs/new', label: 'Post New Job', icon: PlusCircle },
  { to: '/recruiter/jobs', label: 'Manage Jobs & Ranks', icon: Briefcase, end: true },
  { to: '/recruiter/interviews', label: 'Interviews', icon: Calendar },
  { to: '/recruiter/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/recruiter/notifications', label: 'Notifications', icon: Bell },
  { to: '/recruiter/settings', label: 'Settings', icon: Settings },
];

export function RecruiterLayout({ title, children }) {
  return (
    <DashboardLayout title={title} navItems={recruiterNav}>
      {children}
    </DashboardLayout>
  );
}
