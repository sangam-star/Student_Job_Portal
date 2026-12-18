import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '../../../components/common/ProtectedRoute';
import { StudentLayout } from '../StudentLayout';
import { StudentDashboardPage } from '../pages/StudentDashboardPage';
import { ProfileWizardPage } from '../pages/ProfileWizardPage';
import { RecommendedJobsPage } from '../pages/RecommendedJobsPage';
import { StudentApplicationsPage } from '../pages/StudentApplicationsPage';
import { SavedJobsPage } from '../pages/SavedJobsPage';
import { ResumeManagerPage } from '../pages/ResumeManagerPage';
import { NotificationsPage } from '../../../pages/shared/NotificationsPage';
import { AccountSettingsPage } from '../../../pages/shared/AccountSettingsPage';

export function StudentRoutes() {
  return (
    <ProtectedRoute allowedRoles={['student']}>
      <Routes>
        <Route
          path="onboarding"
          element={
            <StudentLayout title="Profile Completion Wizard">
              <ProfileWizardPage onboardingMode />
            </StudentLayout>
          }
        />
        <Route
          path="dashboard"
          element={
            <ProtectedRoute allowedRoles={['student']} requireCompletedProfile>
              <StudentLayout title="Student Dashboard">
                <StudentDashboardPage />
              </StudentLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="profile"
          element={
            <StudentLayout title="My Profile">
              <ProfileWizardPage />
            </StudentLayout>
          }
        />
        <Route
          path="recommendations"
          element={
            <StudentLayout title="Job Recommendations">
              <RecommendedJobsPage />
            </StudentLayout>
          }
        />
        <Route
          path="applications"
          element={
            <StudentLayout title="My Applications">
              <StudentApplicationsPage />
            </StudentLayout>
          }
        />
        <Route
          path="saved"
          element={
            <StudentLayout title="Saved Jobs">
              <SavedJobsPage />
            </StudentLayout>
          }
        />
        <Route
          path="resumes"
          element={
            <StudentLayout title="Resume Management">
              <ResumeManagerPage />
            </StudentLayout>
          }
        />
        <Route
          path="notifications"
          element={
            <StudentLayout title="Notifications">
              <NotificationsPage />
            </StudentLayout>
          }
        />
        <Route
          path="settings"
          element={
            <StudentLayout title="Account Settings">
              <AccountSettingsPage />
            </StudentLayout>
          }
        />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </ProtectedRoute>
  );
}
