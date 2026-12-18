# REST API Documentation

All endpoints return a standardized JSON envelope:
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```
Cookie-authenticated state-changing requests (`POST`, `PUT`, `DELETE`) require the `X-CSRF-Token` header matching the `ssjp_csrf` cookie. `Authorization: Bearer <token>` is also supported.

## 1. Authentication (`/api/auth`)
- `POST /api/auth/register` — Register `student` or `recruiter` (rejects `admin`).
- `POST /api/auth/login` — Authenticate and issue HTTP-only JWT cookie + CSRF cookie.
- `POST /api/auth/logout` — Clear session cookies.
- `POST /api/auth/forgot-password` — Generate SHA-256 reset token (1-hour expiry).
- `POST /api/auth/reset-password` — Reset password using valid token.
- `GET /api/auth/me` — Retrieve authenticated user context and onboarding state.
- `PUT /api/auth/change-password` — Update password for authenticated user.

## 2. Public & Jobs (`/api/jobs`)
- `GET /api/jobs/landing` — Platform counters, featured jobs, and categories.
- `GET /api/jobs/categories` — Active job categories with open position counts.
- `GET /api/jobs/skills` — Master skills catalog (optional `?q=`).
- `GET /api/jobs` — Search/filter published jobs (`q`, `category_id`, `job_type`, `work_mode`, `location`, `sort`, `page`, `limit`).
- `GET /api/jobs/:id` — Full job details (+ student match context when signed in).
- `GET /api/jobs/:id/recommendation` *(student)* — Detailed TF-IDF match breakdown for job.
- `POST /api/jobs/:id/apply` *(student)* — Apply with resume & cover letter (prevents duplicates & expired jobs).
- `POST /api/jobs/:id/save` *(student)* — Bookmark/unbookmark a job.
- `POST /api/jobs/report` *(auth)* — File a moderation report.

## 3. Recommendations (`/api/recommendations`)
- `GET /api/recommendations` *(student)* — Personalized TF-IDF job matches sorted descending.
- `POST /api/recommendations/recalculate` *(student)* — Force fresh recalculation from MySQL.

## 4. Student Module (`/api/student`)
- `GET /api/student/dashboard` — KPIs, recommendations, recent jobs, charts, skill gap insights.
- `GET /api/student/profile` | `PUT /api/student/profile` — Profile + DB-derived completion status.
- `POST /api/student/profile/complete` — Finalize 7-step onboarding wizard.
- `POST /api/student/profile/picture` — Upload avatar image.
- `GET|POST /api/student/education`, `PUT|DELETE /api/student/education/:id`
- `GET|POST /api/student/skills`, `DELETE /api/student/skills/:id`
- `GET|POST /api/student/projects`, `PUT|DELETE /api/student/projects/:id`
- `GET|POST /api/student/certifications`, `DELETE /api/student/certifications/:id`
- `GET|POST /api/student/experience`, `DELETE /api/student/experience/:id`, `POST /api/student/experience/skip`
- `GET /api/student/resumes`, `POST /api/student/resume`, `PUT /api/student/resume/:id/primary`, `DELETE /api/student/resume/:id`
- `GET /api/student/applications`, `GET /api/student/applications/:id`, `PUT /api/student/applications/:id/withdraw`
- `GET /api/student/saved-jobs`

## 5. Recruiter Module (`/api/recruiter`)
- `GET /api/recruiter/dashboard` & `GET /api/recruiter/analytics`
- `GET|PUT /api/recruiter/company` — Create/update company profile.
- `GET|POST /api/recruiter/jobs`, `GET|PUT /api/recruiter/jobs/:id`
- `GET /api/recruiter/jobs/:id/applicants`
- `GET /api/recruiter/jobs/:id/rankings` — Ranked applicants with weighted criteria scores.
- `POST /api/recruiter/jobs/:id/rankings/recalculate` — Force recalculation.
- `GET /api/recruiter/applications/:id` — Detailed candidate view + score breakdown.
- `PUT /api/recruiter/applications/:id/status` — Update candidate status & notify student.
- `POST /api/recruiter/applications/:id/interviews` & `GET /api/recruiter/interviews`

## 6. Administrator Module (`/api/admin`)
- `GET /api/admin/dashboard` & `GET /api/admin/analytics`
- `GET /api/admin/users`, `PUT /api/admin/users/:id/status`
- `PUT /api/admin/recruiters/:id/verify`
- `GET /api/admin/companies`, `PUT /api/admin/companies/:id/verify`
- `GET /api/admin/jobs`, `PUT /api/admin/jobs/:id/approve`, `DELETE /api/admin/jobs/:id`
- `GET /api/admin/applications`
- `GET|POST /api/admin/categories`, `PUT /api/admin/categories/:id`
- `GET|POST /api/admin/skills`, `PUT /api/admin/skills/:id`
- `GET /api/admin/reports`, `PUT /api/admin/reports/:id`
- `GET /api/admin/logs`
- `GET|PUT /api/admin/settings`

## 7. Notifications & Secure Files
- `GET /api/notifications`, `PUT /api/notifications/:id/read`, `PUT /api/notifications/read-all`
- `GET /api/resumes/:id/download` — Authorized PDF resume download (owner, hiring recruiter, or admin only).
