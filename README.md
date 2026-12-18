# Smart Student Job Portal

**Algorithm-Based Full-Stack Recruitment Platform (BCA 6th Semester Academic Project)**

Smart Student Job Portal connects college students and fresh graduates with internships, part-time roles, and entry-level opportunities. It features an automated 7-step profile completion workflow, a **Content-Based Job Recommendation Algorithm (TF-IDF + Cosine Similarity)**, and a **Weighted Multi-Criteria Applicant Ranking Algorithm**.

---

## Table of Contents
1. [Problem Statement & Objectives](#problem-statement--objectives)
2. [Technology Stack](#technology-stack)
3. [System Architecture & Folder Structure](#system-architecture--folder-structure)
4. [Installation & XAMPP/MySQL Setup](#installation--xamppmysql-setup)
5. [Running the Application](#running-the-application)
6. [Demo Accounts & Presentation Walkthrough](#demo-accounts--presentation-walkthrough)
7. [Algorithm Overview](#algorithm-overview)
8. [API Overview](#api-overview)
9. [Automated Testing](#automated-testing)
10. [Troubleshooting](#troubleshooting)

---

## Problem Statement & Objectives
Traditional campus job boards return flat keyword lists, leaving students unsure which jobs match their qualifications and forcing recruiters to manually screen dozens of resumes without structured comparison.

**Objectives:**
- Guide students through a verified 7-step profile completion wizard persisted in MySQL.
- Compute personalized 0–100% job compatibility scores using TF-IDF & Cosine Similarity with matched/missing skill explanations.
- Rank job applicants transparently using weighted multi-criteria scoring (40% Skills, 20% Education, 15% Experience, 15% Projects, 10% Certifications) as human decision support.
- Enforce role-based access control (`student`, `recruiter`, `admin`), secure PDF resume handling, notifications, and live database-driven analytics.

---

## Technology Stack
- **Frontend:** React 18, Vite, JavaScript (ES6+), React Router DOM v6, Tailwind CSS, Axios, Recharts, Lucide React, React Hook Form.
- **Backend:** Node.js, Express.js, JWT (HTTP-only cookies + CSRF protection & Bearer support), bcrypt, Joi, Multer, Nodemailer, Helmet, Express Rate Limit.
- **Database:** MySQL (via XAMPP) using `mysql2/promise` with parameterized queries, foreign keys, indexes, and transactions.
- **Testing:** Jest, Supertest, Vitest, React Testing Library.

---

## System Architecture & Folder Structure
```text
smart-student-job-portal/
├── backend/
│   ├── database/
│   │   ├── schema.sql
│   │   ├── initDb.js
│   │   └── seed.js
│   ├── src/
│   │   ├── algorithms/
│   │   │   ├── jobRecommendation/ (tfidf.js, cosineSimilarity.js, recommendationEngine.js)
│   │   │   └── applicantRanking/  (scoring.js, rankingEngine.js)
│   │   ├── config/                (db.js, env.js, mailer.js)
│   │   ├── middleware/            (auth.js, validate.js, upload.js, errorHandler.js)
│   │   ├── modules/               (auth, student, recruiter, admin, jobs, notifications)
│   │   ├── routes/                (index.js, resume.routes.js)
│   │   ├── services/              (profileCompletion.service.js)
│   │   └── utils/                 (apiResponse.js, auditLogger.js, slugify.js)
│   ├── tests/
│   └── uploads/                   (resumes/, profiles/)
├── frontend/
│   └── src/
│       ├── components/            (common, layout, ui)
│       ├── context/               (AuthContext, ToastContext)
│       ├── modules/               (student, recruiter, admin)
│       ├── pages/                 (LandingPage, PublicJobsPage, JobDetailPage, auth, shared)
│       ├── services/              (api.js)
│       └── utils/                 (formatters.js)
└── docs/
    ├── project-architecture.md
    ├── database-design.md
    ├── api-documentation.md
    ├── algorithm-documentation.md
    └── testing-report.md
```

---

## Installation & XAMPP/MySQL Setup

### Prerequisites
- **Node.js** v18+ (tested on Node v24)
- **XAMPP** (with MySQL running on port `3306`)

### 1. Start MySQL in XAMPP
Open **XAMPP Control Panel** and click **Start** next to **MySQL**.

### 2. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and verify the database settings match your XAMPP MySQL setup:
```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=student_job_portal
JWT_SECRET=your_secure_secret_key
DEMO_USER_PASSWORD=Password@123
```

### 3. Install Dependencies
```bash
cd backend
npm install

cd ../frontend
npm install
```

### 4. Initialize Schema & Seed Demo Data
```bash
cd backend
npm run db:init
npm run db:seed
```
*(Alternatively, you can import `backend/database/schema.sql` using phpMyAdmin and then run `npm run db:seed` to populate bcrypt-hashed users and computed algorithmic scores.)*

---

## Running the Application
Start the backend and frontend in separate terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend App (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

---

<!-- ## Demo Accounts & Presentation Walkthrough
All seeded demo accounts use password: **`Password@123`** (for local development/demo only).

| Role | Email | Password | Capabilities to Demonstrate |
|---|---|---|---|
| **Student** | `student@smartportal.com` | `Password@123` | View TF-IDF match percentages, matched/missing skills, apply to jobs, track applications, edit 7-step profile |
| **Recruiter** | `recruiter@smartportal.com` | `Password@123` | Create/edit jobs, execute Weighted Applicant Ranking on *Full-Stack Web Developer Intern*, view score breakdowns, shortlist/schedule interviews |
| **Admin** | `admin@smartportal.com` | `Password@123` | Moderate pending jobs (*Junior Kubernetes Engineer*), verify companies, manage users/skills/categories, inspect audit logs & analytics |

--- -->

## Algorithm Overview
1. **Content-Based Job Recommendation (`backend/src/algorithms/jobRecommendation/`)**:
   `Final Match = 0.70 × Text Similarity (TF-IDF Cosine) + 0.15 × Education + 0.10 × Experience + 0.05 × Preference`
2. **Weighted Applicant Ranking (`backend/src/algorithms/applicantRanking/`)**:
   `Final Score = 0.40 × Skills + 0.20 × Education + 0.15 × Experience + 0.15 × Projects + 0.10 × Certifications`

See [docs/algorithm-documentation.md](docs/algorithm-documentation.md) for mathematical derivations, pseudocode, complexity analysis, and sample calculations.

---

## Automated Testing
Run backend algorithm unit tests and Supertest + MySQL integration tests:
```bash
cd backend
npm test
```

Run frontend component & validation tests:
```bash
cd frontend
npm test
```

---

## Troubleshooting
- **MySQL Connection Refused (`ECONNREFUSED`)**: Ensure XAMPP MySQL is running on port `3306` and `DB_HOST=localhost`.
- **Empty Jobs / Recommendations**: Run `npm run db:init` followed by `npm run db:seed` inside `backend/`.
- **Resume Upload Rejected**: Only `.pdf` files up to `5 MB` are accepted; executable extensions are blocked.
- **Windows Application Control blocking native Rollup binary**: `frontend/package.json` includes an `overrides` entry mapping `rollup` to `@rollup/wasm-node` for compatibility.
