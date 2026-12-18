# Security Audit Report - Smart Student Job Portal

Date: 2026-12-18 (workspace date)
Scope: `/backend` (Express + MySQL) and `/frontend` (React + Vite)

## Method
Reviewed: auth middleware/routes/service/controller/validation, all module routes/controllers/services/validations, upload/error middleware, env/db config, app/server bootstrap, resume download route, frontend `AuthContext`, `services/api.js`, route guards, auth pages, settings page. Also scanned for dynamic SQL patterns and `dangerouslySetInnerHTML`/`localStorage` usage.

## Endpoint Inventory

| Method | Path | Auth | Role | Validation | Notes / Gaps |
|---|---|---|---|---|---|
| GET | /api/health | none | public | none | OK (public). |
| POST | /api/auth/register | none | public (student/recruiter only) | Joi body | Rate limited. Missing common-password/name/email containment check; no audit for failure; duplicate email race can surface as DB error; no email verification. |
| POST | /api/auth/login | none | public | Joi body | Generic invalid creds. **Missing** per-account/IP lockout, failed-attempt audit, token_version in JWT, session idle controls. Suspended message leaks account state (but required by task to be clear). |
| POST | /api/auth/logout | none | public | none | Only clears cookies; **does not** invalidate server-side session/token_version. |
| POST | /api/auth/forgot-password | none | public | Joi body | Generic response. Token hashed (good) but expiry 1h (should be 30m). **Missing** session invalidation on reset, audit log, admin-public-flow block. |
| POST | /api/auth/reset-password | none | public | Joi body | **Missing** session invalidation/token_version bump, audit log, common-password check. |
| GET | /api/auth/me | authenticate | any authenticated | none | Depends on middleware; no token_version/idle enforcement. |
| PUT | /api/auth/change-password | authenticate | any authenticated | Joi body | Requires current password (good). **Missing** other-session invalidation/token_version bump, audit log, common-password check. |
| GET | /api/student/dashboard | authenticate+authorize | student | none | Controller uses token user id (good). |
| GET/PUT | /api/student/profile | authenticate+authorize | student | PUT body Joi | No param/query validation needed; ownership by token (good). |
| POST | /api/student/profile/picture | authenticate+authorize | student | multer only | No MIME magic-byte check; no old-file cleanup. |
| POST | /api/student/profile/complete | authenticate+authorize | student | none | OK. |
| GET/POST | /api/student/education | authenticate+authorize | student | POST body Joi | OK. |
| PUT/DELETE | /api/student/education/:id | authenticate+authorize | student | PUT body Joi; **no params** | IDOR protected by student_id check in SQL (good). Missing param validation. |
| GET/POST | /api/student/skills | authenticate+authorize | student | POST body Joi | No max skills count limit. |
| DELETE | /api/student/skills/:id | authenticate+authorize | student | **no params** | Ownership checked. |
| GET/POST/PUT/DELETE | /api/student/projects* | authenticate+authorize | student | body Joi on POST/PUT; **no params** | Ownership checked. |
| GET/POST/DELETE | /api/student/certifications* | authenticate+authorize | student | body Joi; **no params** | Ownership checked. |
| GET/POST/DELETE | /api/student/experience* | authenticate+authorize | student | body Joi; **no params** | Ownership checked. |
| POST | /api/student/experience/skip | authenticate+authorize | student | none | OK. |
| GET | /api/student/resumes | authenticate+authorize | student | none | OK. |
| POST | /api/student/resume | authenticate+authorize | student | multer only | No magic-byte PDF check; no per-student resume count limit. |
| PUT | /api/student/resume/:id/primary | authenticate+authorize | student | **no params** | Ownership checked. |
| DELETE | /api/student/resume/:id | authenticate+authorize | student | **no params** | Ownership checked. Deletes file. |
| GET | /api/student/applications | authenticate+authorize | student | none | OK. |
| GET | /api/student/applications/:id | authenticate+authorize | student | **no params** | Ownership checked. |
| PUT | /api/student/applications/:id/withdraw | authenticate+authorize | student | **no params/body** | Ownership checked; state guard partial. |
| GET | /api/student/saved-jobs | authenticate+authorize | student | none | OK. |
| GET | /api/recruiter/dashboard | authenticate+authorize | recruiter | none | Scoped by recruiter profile. |
| GET | /api/recruiter/analytics | authenticate+authorize | recruiter | none | Same as dashboard. |
| GET/PUT | /api/recruiter/company | authenticate+authorize | recruiter | PUT body Joi | Scoped. |
| POST | /api/recruiter/jobs | authenticate+authorize | recruiter | Joi body | Missing future-deadline check, salary min<=max in schema (service checks), status limited (good). Does not block suspended recruiter logically beyond auth; also company verification rule not enforced. |
| GET | /api/recruiter/jobs | authenticate+authorize | recruiter | none | Scoped. |
| GET/PUT | /api/recruiter/jobs/:id | authenticate+authorize | recruiter | PUT body Joi; **no params** | Ownership checked. |
| GET | /api/recruiter/jobs/:id/applicants | authenticate+authorize | recruiter | **no params** | Ownership checked. |
| GET | /api/recruiter/jobs/:id/rankings | authenticate+authorize | recruiter | **no params** | Ownership checked. |
| POST | /api/recruiter/jobs/:id/rankings/recalculate | authenticate+authorize | recruiter | **no params** | Ownership checked. |
| GET | /api/recruiter/applications/:id | authenticate+authorize | recruiter | **no params** | Ownership checked via job recruiter join. |
| PUT | /api/recruiter/applications/:id/status | authenticate+authorize | recruiter | Joi body; **no params** | Ownership checked. **Missing state machine**; allows invalid jumps and allows setting interview_scheduled without interview record. |
| POST | /api/recruiter/applications/:id/interviews | authenticate+authorize | recruiter | Joi body; **no params** | Ownership checked. Missing future-date validation; no duplicate/overlap guard. |
| GET | /api/recruiter/interviews | authenticate+authorize | recruiter | none | Scoped. |
| GET | /api/admin/dashboard | authenticate+authorize | admin | none | OK. |
| GET | /api/admin/analytics | authenticate+authorize | admin | none | OK. |
| GET | /api/admin/users | authenticate+authorize | admin | **no query validation** | Filters raw query params. |
| PUT | /api/admin/users/:id/status | authenticate+authorize | admin | Joi body; **no params** | **Critical gaps:** no self-suspend protection, no last-admin protection, no token invalidation, no notification, no transaction for side effects. |
| PUT | /api/admin/recruiters/:id/verify | authenticate+authorize | admin | Joi body; **no params** | No notification/audit detail consistency; no transaction; no stale-cache handling. |
| GET | /api/admin/companies | authenticate+authorize | admin | **no query validation** | OK. |
| PUT | /api/admin/companies/:id/verify | authenticate+authorize | admin | Joi body; **no params** | **Missing** transaction/notification/audit completeness/cache invalidation/consistent propagation on unverification. |
| GET | /api/admin/jobs | authenticate+authorize | admin | **no query validation** | OK. |
| PUT | /api/admin/jobs/:id/approve | authenticate+authorize | admin | Joi body; **no params** | No notification to recruiter; invalidates recommendations only on publish; no transaction. |
| DELETE | /api/admin/jobs/:id | authenticate+authorize | admin | **no params** | No recruiter notification; no explicit cache invalidation. |
| GET | /api/admin/applications | authenticate+authorize | admin | **no query validation** | OK. |
| GET/POST/PUT | /api/admin/categories* | authenticate+authorize | admin | body Joi; **no params** | No duplicate/case-insensitive conflict handling on update; no stale-cache invalidation on rename/disable. |
| GET/POST/PUT | /api/admin/skills* | authenticate+authorize | admin | body Joi; **no params** | Update lacks uniqueness conflict handling; rename can stale recommendation/ranking cached JSON names. |
| GET/PUT | /api/admin/reports* | authenticate+authorize | admin | body Joi; **no params/query validation** | OK basic. |
| GET | /api/admin/logs | authenticate+authorize | admin | **no query validation** | limit capped in service. |
| GET/PUT | /api/admin/settings | authenticate+authorize | admin | PUT body Joi | Settings values accept any string up to 255; no key whitelist. |
| GET | /api/jobs/landing | none | public | none | Public. |
| GET | /api/jobs/categories | none | public | none | Public. |
| GET | /api/jobs/skills | none | public | **no query validation** | `q` unvalidated length. |
| GET | /api/jobs | optionalAuthenticate | public (personalized if student) | **no query validation** | Sort whitelisted in code (good). page/limit bounded in code. Missing schema validation. |
| GET | /api/jobs/:id | optionalAuthenticate | public | **no params** | Hides unpublished from non-privileged. Does not block suspended recruiter/company-hidden rule except publication status. |
| GET | /api/jobs/:id/recommendation | authenticate+authorize | student | **no params** | OK. |
| POST | /api/jobs/:id/apply | authenticate+authorize | student | Joi body; **no params** | Checks published/deadline/duplicate (good). **Missing** company/recruiter suspension/verification rule; missing transaction for re-apply path race? unique constraint exists. |
| POST | /api/jobs/:id/save | authenticate+authorize | student | **no params** | OK. |
| POST | /api/jobs/report | authenticate | any authenticated | Joi body | No param; target existence not validated. |
| GET | /api/recommendations | authenticate+authorize | student | **no query validation** | Uses query includeApplied boolean string. |
| POST | /api/recommendations/recalculate | authenticate+authorize | student | none | OK. |
| GET | /api/notifications | authenticate | any authenticated | **no query validation** | limit/offset parsed but not Joi-validated. |
| PUT | /api/notifications/read-all | authenticate | any authenticated | none | OK. |
| PUT | /api/notifications/:id/read | authenticate | any authenticated | **no params** | Ownership checked. |
| GET | /api/resumes/:id/download | authenticate | owner/recruiter-with-application/admin | **no params** | Good object-level checks; uses basename. No audit log. |

## Findings (Prioritized)

### Critical
1. **No server-side session invalidation on suspend/password change/reset/logout.** JWT only contains `{userId, role}` and expires in 7d; middleware trusts JWT except DB status lookup. Suspended user remains logged in until JWT expires. (`backend/src/modules/auth/auth.service.js`, `auth.controller.js`, `middleware/auth.js`, `config/env.js`)
2. **Admin can suspend/demote any account including self and last active admin.** No safeguards in `admin.service.updateUserStatus`. (`backend/src/modules/admin/admin.service.js`)
3. **No token version / auth state version in schema or token.** Required for immediate invalidation. (`schema.sql`, auth service/middleware)
4. **No idle-timeout enforcement server-side.** 7d JWT + no activity tracking. (`env.js`, `auth.controller.js`, middleware)

### High
5. **Login brute-force protection missing.** Only coarse IP rate limit (60/15min on auth routes). No per-account lockout, no failed-attempt audit. (`auth.routes.js`, `auth.service.js`)
6. **Forgot/reset password flow gaps.** Reset token expiry 1h (req 30m); reset does not invalidate sessions; no audit logs; admin reset not blocked from public flow; reset returns dev token in development (acceptable only for local dev but must not leak in prod). (`auth.service.js`, `auth.controller.js`)
7. **Change password does not invalidate other sessions.** (`auth.service.js`)
8. **Frontend has no global 401/403 session-expiry handling.** No interceptor redirect/clear state; tokens mirrored in `sessionStorage` (Bearer fallback) and CSRF in sessionStorage. (`frontend/src/services/api.js`, `frontend/src/context/AuthContext.jsx`)
9. **Protected-route/login UX gaps.** Login/register do not redirect already-authenticated users; login does not restore intended destination from `location.state.from`. No idle warning modal/tab sync. (`LoginPage.jsx`, `RegisterPage.jsx`, `ProtectedRoute.jsx`, `App.jsx`)
10. **Company/recruiter verification propagation incomplete.** `verifyCompany`/`verifyRecruiter` do not notify, do not consistently audit metadata, no transaction, no cache invalidation; unverification does not force stale recommendation/ranking refresh where needed. (`admin.service.js`)
11. **Suspended recruiter effect not enforced on jobs/public visibility.** Published jobs from suspended recruiter remain visible/applicable. Need consistent rule. (`jobs.service.js`, recruiter/admin services)
12. **Application status state machine missing.** Recruiter can jump statuses arbitrarily and can set `interview_scheduled` without creating interview. (`recruiter.service.js`, `recruiter.validation.js`)
13. **Many endpoints missing param/query Joi validation.** IDs, pagination, filters, sort, boolean flags not validated consistently. (`admin.routes.js`, student/recruiter/jobs/notifications/resume routes`)

### Medium
14. **Password policy incomplete.** No common-password denylist, no check for password containing email/name; frontend only checks complexity. (`auth.validation.js`, `RegisterPage.jsx`, reset/change flows)
15. **Upload hardening incomplete.** PDF/image validation checks extension+MIME only, not magic bytes; no max resumes per student; profile picture replacement does not delete old file. (`upload.js`, student.service.js`)
16. **Mass-assignment/unknown query fields not fully constrained.** Body uses `stripUnknown` (good) but query/params often unvalidated. (`validate.js`, routes)
17. **Admin settings key whitelist missing.** Arbitrary setting keys accepted. (`admin.validation.js`, admin.service.js`)
18. **Audit logging incomplete for security actions.** Missing failed login, logout, change/reset password, some admin actions lack full actor/target details. (`auth.service.js`, admin/recruiter services)
19. **DB uniqueness/error mapping gaps.** Duplicate email race can become 500; some updates (skill/category rename) can throw DB duplicate errors not mapped to 409.
20. **No email verification flow.** (Optional/medium)
21. **Potential stale caches on taxonomy changes.** Skill/category rename/update may leave stale recommendation/ranking JSON text; disabling skills/categories not propagated.

### Low
22. **CORS allows localhost origins in all envs.** Acceptable for dev; should be tightened by env.
23. **Error handler returns raw `err.message` for non-operational <500 errors.** Could leak unexpected messages.
24. **No explicit request size/rate limits for uploads beyond global limits.** Global limiter exists; multer has file size limits.

## IDOR Review (current)
- Student-owned resources: queried by `student_profile` derived from authenticated user and `WHERE ... student_id = ?` / `id=? AND student_id=?` (good). 
- Recruiter-owned resources: checked via recruiter profile ownership joins (`jobs.recruiter_id`, applications through job ownership) (good).
- Resume download: owner/admin/recruiter-with-non-withdrawn application access (good). 
- Notifications: filtered by `user_id` (good).
- Admin routes: role-gated.
- Risk remains if auth middleware trusts stale JWT (Critical #1).

## SQL / XSS / File Safety
- No `dangerouslySetInnerHTML` found in frontend.
- SQL uses parameterized queries/placeholders; dynamic IN placeholders are generated from array length, not user values. Dynamic ORDER BY in jobs search uses fixed whitelist strings. Admin user filter builds WHERE clauses with parameter placeholders.
- File uploads: random names, extension+MIME checks, resume download path uses `basename` and authenticated route. Missing magic-byte verification and resume count limit.

## Planned Fix Direction (for implementation phase)
- Add `token_version`, `last_activity_at` (or equivalent), login lockout fields to users; include `tokenVersion` in JWT; recheck version/status/activity on every auth request; bump version on suspend/password reset/change/logout-all.
- Add session idle timeout config (`SESSION_IDLE_MINUTES`) and enforce in middleware with rolling update.
- Add consistent auth error codes (`SESSION_EXPIRED`, `ACCOUNT_SUSPENDED`, `SESSION_INVALIDATED`, `CSRF_INVALID`) for frontend handling.
- Add login lockout/audit and generic messages; block admin forgot-password public flow.
- Add transactions + notifications + audit + stale invalidation for admin verify/unverify/suspend/job moderation.
- Add param/query validation schemas across routes; tighten body schemas.
- Add PDF/JPG/PNG/WEBP magic-byte checks and resume count limit.
- Frontend: Axios interceptor for auth failures, AuthContext session handling, idle timer modal + tab sync, login redirect-back, block logged-in users from auth pages, matching password validation.
- Add migration script (non-destructive) + schema/seed updates; add tests.
