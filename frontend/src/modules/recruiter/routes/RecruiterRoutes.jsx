import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '../../../components/common/ProtectedRoute';
import { RecruiterLayout } from '../RecruiterLayout';
import { RecruiterDashboardPage } from '../pages/RecruiterDashboardPage';
import { CompanyProfilePage } from '../pages/CompanyProfilePage';
import { RecruiterJobsPage } from '../pages/RecruiterJobsPage';
import { JobFormPage } from '../pages/JobFormPage';
import { RankedApplicantsPage } from '../pages/RankedApplicantsPage';
import { ApplicantDetailPage } from '../pages/ApplicantDetailPage';
import { RecruiterInterviewsPage } from '../pages/RecruiterInterviewsPage';
import { NotificationsPage } from '../../../pages/shared/NotificationsPage';
import { AccountSettingsPage } from '../../../pages/shared/AccountSettingsPage';

export function RecruiterRoutes() {
  return (
    <ProtectedRoute allowedRoles={['recruiter']}>
      <Routes>
        <Route
          path="dashboard"
          element={
            <RecruiterLayout title="Recruiter Dashboard">
              <RecruiterDashboardPage />
            </RecruiterLayout>
          }
        />
        <Route
          path="company"
          element={
            <RecruiterLayout title="Company Profile">
              <CompanyProfilePage />
            </RecruiterLayout>
          }
        />
        <Route
          path="jobs"
          element={
            <RecruiterLayout title="Manage Jobs">
              <RecruiterJobsPage />
            </RecruiterLayout>
          }
        />
        <Route
          path="jobs/new"
          element={
            <RecruiterLayout title="Post New Job">
              <JobFormPage />
            </RecruiterLayout>
          }
        />
        <Route
          path="jobs/:id/edit"
          element={
            <RecruiterLayout title="Edit Job">
              <JobFormPage />
            </RecruiterLayout>
          }
        />
        <Route
          path="jobs/:id/rankings"
          element={
            <RecruiterLayout title="Ranked Applicants">
              <RankedApplicantsPage />
            </RecruiterLayout>
          }
        />
        <Route
          path="jobs/:id/applicants"
          element={
            <RecruiterLayout title="Ranked Applicants">
              <RankedApplicantsPage />
            </RecruiterLayout>
          }
        />
        <Route
          path="applications/:id"
          element={
            <RecruiterLayout title="Candidate Evaluation">
              <ApplicantDetailPage />
            </RecruiterLayout>
          }
        />
        <Route
          path="interviews"
          element={
            <RecruiterLayout title="Interview Schedule">
              <RecruiterInterviewsPage />
            </RecruiterLayout>
          }
        />
        <Route
          path="analytics"
          element={
            <RecruiterLayout title="Recruitment Analytics">
              <RecruiterDashboardPage analyticsOnly />
            </RecruiterLayout>
          }
        />
        <Route
          path="notifications"
          element={
            <RecruiterLayout title="Notifications">
              <NotificationsPage />
            </RecruiterLayout>
          }
        />
        <Route
          path="settings"
          element={
            <RecruiterLayout title="Account Settings">
              <AccountSettingsPage />
            </RecruiterLayout>
          }
        />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </ProtectedRoute>
  );
}
