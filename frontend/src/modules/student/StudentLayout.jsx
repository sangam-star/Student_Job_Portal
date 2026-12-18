import React from 'react';
import {
  LayoutDashboard,
  UserCheck,
  Sparkles,
  Search,
  Bookmark,
  FileText,
  Send,
  Bell,
  Settings,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';

const studentNav = [
  { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/student/profile', label: 'My Profile & Wizard', icon: UserCheck },
  { to: '/student/recommendations', label: 'Recommended Jobs', icon: Sparkles },
  { to: '/jobs', label: 'Browse All Jobs', icon: Search },
  { to: '/student/saved', label: 'Saved Jobs', icon: Bookmark },
  { to: '/student/applications', label: 'My Applications', icon: Send },
  { to: '/student/resumes', label: 'Resume Manager', icon: FileText },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
  { to: '/student/settings', label: 'Account Settings', icon: Settings },
];

export function StudentLayout({ title, children }) {
  return (
    <DashboardLayout title={title} navItems={studentNav}>
      {children}
    </DashboardLayout>
  );
}
