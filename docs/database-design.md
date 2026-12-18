# Database Design Documentation

## 1. Overview
The database (`smart_student_job_portal`) is designed in **Third Normal Form (3NF)** using the InnoDB storage engine on MySQL 8.0+ / MariaDB (XAMPP). Referential integrity is enforced with `FOREIGN KEY` constraints (`ON DELETE CASCADE` for profile children, `ON DELETE RESTRICT` for category taxonomy).

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| STUDENT_PROFILES : "has"
    USERS ||--o| RECRUITER_PROFILES : "has"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ AUDIT_LOGS : "performs"
    USERS ||--o{ REPORTS : "submits"

    COMPANIES ||--o{ RECRUITER_PROFILES : "employs"
    COMPANIES ||--o{ JOBS : "posts"
    RECRUITER_PROFILES ||--o{ JOBS : "manages"
    JOB_CATEGORIES ||--o{ JOBS : "classifies"

    STUDENT_PROFILES ||--o{ EDUCATION : "has"
    STUDENT_PROFILES ||--o{ STUDENT_SKILLS : "possesses"
    SKILLS ||--o{ STUDENT_SKILLS : "referenced_by"
    STUDENT_PROFILES ||--o{ PROJECTS : "built"
    STUDENT_PROFILES ||--o{ CERTIFICATIONS : "earned"
    STUDENT_PROFILES ||--o{ EXPERIENCES : "worked"
    STUDENT_PROFILES ||--o{ RESUMES : "uploads"

    JOBS ||--o{ JOB_SKILLS : "requires"
    SKILLS ||--o{ JOB_SKILLS : "listed_in"

    STUDENT_PROFILES ||--o{ SAVED_JOBS : "bookmarks"
    JOBS ||--o{ SAVED_JOBS : "bookmarked_by"

    JOBS ||--o{ APPLICATIONS : "receives"
    STUDENT_PROFILES ||--o{ APPLICATIONS : "submits"
    APPLICATIONS ||--o{ APPLICATION_STATUS_HISTORY : "tracks"
    APPLICATIONS ||--o{ INTERVIEWS : "schedules"

    STUDENT_PROFILES ||--o{ JOB_RECOMMENDATIONS : "receives"
    JOBS ||--o{ JOB_RECOMMENDATIONS : "scored_for"

    APPLICATIONS ||--o| APPLICANT_RANKINGS : "ranked_in"
    JOBS ||--o{ APPLICANT_RANKINGS : "ranks"
```

## 3. Core Table Groups
- **Identity & Profiles**: `users`, `student_profiles`, `recruiter_profiles`, `companies`.
- **Academic & Career Credentials**: `education`, `skills`, `student_skills`, `projects`, `certifications`, `experiences`, `resumes`.
- **Recruitment & Applications**: `job_categories`, `jobs`, `job_skills`, `saved_jobs`, `applications`, `application_status_history`, `interviews`.
- **Algorithmic Persistence**: `job_recommendations`, `applicant_rankings`.
- **Governance & Engagement**: `notifications`, `reports`, `audit_logs`, `system_settings`.

## 4. Indexing & Transactions
- Composite indexes on `(status, application_deadline)`, `(category_id, job_type, work_mode)`, `(student_id, final_score DESC)`, `(job_id, rank_position ASC)`, and `(user_id, is_read, created_at DESC)`.
- Unique constraints prevent duplicate student skills (`uq_student_skill`), duplicate job skills (`uq_job_skill`), duplicate saved jobs (`uq_saved_job`), and duplicate applications (`uq_application_job_student`).
- Transactions wrap multi-step registration, job creation with skills, application submission with status history + notifications, and interview scheduling.
