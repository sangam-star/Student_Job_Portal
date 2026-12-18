# System Architecture Documentation

## 1. Architectural Pattern
Smart Student Job Portal follows a **modular 3-tier client-server REST architecture**:
1. **Presentation Layer (React SPA)**: Modular UI grouped by role (`student`, `recruiter`, `admin`) plus public discovery pages. Communicates over HTTPS/HTTP JSON via Axios with automatic CSRF double-submit token headers and HTTP-only cookie credentials.
2. **Application & Algorithm Layer (Node.js + Express)**:
   - **Route & Validation Middleware**: Validates request payloads with Joi schemas before controllers execute.
   - **Authentication & RBAC**: Verifies JWT from HTTP-only cookies or `Authorization: Bearer` headers, validates CSRF token for cookie mutations, and enforces role permissions (`student`, `recruiter`, `admin`).
   - **Service Layer & Algorithmic Engines**: Decouples database persistence and algorithmic scoring (`tfidf.js`, `cosineSimilarity.js`, `recommendationEngine.js`, `scoring.js`, `rankingEngine.js`) from HTTP transport.
3. **Data Layer (MySQL / InnoDB)**: 24 normalized relational tables with foreign key constraints, composite indexes, and ACID transactions for critical multi-table operations (registration, job application, status history, interview scheduling).

## 2. Security Architecture
- **Password Storage**: Salted `bcrypt` hashes (cost factor 10).
- **Token Handling**: Signed JWT stored in `httpOnly`, `SameSite=Lax` cookie (`ssjp_token`) paired with a `ssjp_csrf` double-submit CSRF cookie verified on state-changing requests.
- **Private Document Protection**: Resumes are stored outside the public web root (`backend/uploads/resumes/`) with randomized filenames. Access is served strictly through `GET /api/resumes/:id/download` after verifying ownership, recruiter-applicant relationship, or admin privilege.
- **Input & HTTP Hardening**: `helmet`, `cors`, `express-rate-limit`, Joi validation, parameterized SQL queries (`pool.execute`), and audit logging.

## 3. Cache Invalidation Strategy
Algorithmic outputs are persisted in `job_recommendations` and `applicant_rankings` for fast dashboard rendering, paired with an `is_stale` boolean flag:
- Updating student profile, education, skills, projects, certifications, experiences, or resumes marks that student's recommendations and rankings as `is_stale = 1`.
- Creating, updating, or moderating a job marks recommendations (and that job's rankings) as `is_stale = 1`.
- On read, if `is_stale = 1` or missing, the engine automatically recalculates fresh scores from live MySQL data.
