import React from 'react';
import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  Send,
  Tags,
  Flag,
  Activity,
  BarChart3,
  Settings,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';

const adminNav = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/recruiters', label: 'Recruiters & Companies', icon: Building2 },
  { to: '/admin/jobs', label: 'Job Approvals', icon: Briefcase },
  { to: '/admin/applications', label: 'Applications', icon: Send },
  { to: '/admin/taxonomy', label: 'Categories & Skills', icon: Tags },
  { to: '/admin/reports', label: 'Reports', icon: Flag },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/logs', label: 'Activity Logs', icon: Activity },
  { to: '/admin/settings', label: 'Platform Settings', icon: Settings },
];

export function AdminLayout({ title, children }) {
  return (
    <DashboardLayout title={title} navItems={adminNav}>
      {children}
    </DashboardLayout>
  );
}
