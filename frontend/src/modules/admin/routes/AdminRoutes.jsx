import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '../../../components/common/ProtectedRoute';
import { AdminLayout } from '../AdminLayout';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { AdminUsersPage } from '../pages/AdminUsersPage';
import { AdminJobsPage } from '../pages/AdminJobsPage';
import { AdminApplicationsPage } from '../pages/AdminApplicationsPage';
import { AdminTaxonomyPage } from '../pages/AdminTaxonomyPage';
import { AdminReportsPage } from '../pages/AdminReportsPage';
import { AdminLogsPage, AdminSettingsPage } from '../pages/AdminLogsSettingsPage';
import { NotificationsPage } from '../../../pages/shared/NotificationsPage';

export function AdminRoutes() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <Routes>
        <Route
          path="dashboard"
          element={
            <AdminLayout title="Administrator Dashboard">
              <AdminDashboardPage />
            </AdminLayout>
          }
        />
        <Route
          path="students"
          element={
            <AdminLayout title="Student Management">
              <AdminUsersPage roleFilter="student" />
            </AdminLayout>
          }
        />
        <Route
          path="recruiters"
          element={
            <AdminLayout title="Recruiters & Companies">
              <AdminUsersPage roleFilter="recruiter" />
            </AdminLayout>
          }
        />
        <Route
          path="jobs"
          element={
            <AdminLayout title="Job Management & Approval">
              <AdminJobsPage />
            </AdminLayout>
          }
        />
        <Route
          path="applications"
          element={
            <AdminLayout title="Application Monitoring">
              <AdminApplicationsPage />
            </AdminLayout>
          }
        />
        <Route
          path="taxonomy"
          element={
            <AdminLayout title="Categories & Skills">
              <AdminTaxonomyPage />
            </AdminLayout>
          }
        />
        <Route
          path="reports"
          element={
            <AdminLayout title="Reported Content">
              <AdminReportsPage />
            </AdminLayout>
          }
        />
        <Route
          path="analytics"
          element={
            <AdminLayout title="Platform Analytics">
              <AdminDashboardPage analyticsOnly />
            </AdminLayout>
          }
        />
        <Route
          path="logs"
          element={
            <AdminLayout title="System Activity Logs">
              <AdminLogsPage />
            </AdminLayout>
          }
        />
        <Route
          path="settings"
          element={
            <AdminLayout title="Platform Settings">
              <AdminSettingsPage />
            </AdminLayout>
          }
        />
        <Route
          path="notifications"
          element={
            <AdminLayout title="Notifications">
              <NotificationsPage />
            </AdminLayout>
          }
        />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </ProtectedRoute>
  );
}
