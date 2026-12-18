# Smart Student Job Portal

**Algorithm-Based Full-Stack Recruitment Platform (BCA 6th Semester Academic Project)**

Connects college students and fresh graduates with internships, part-time roles, and entry-level jobs. Students get personalized job matches, and recruiters get applicants ranked by a transparent scoring formula. Both algorithms are implemented from scratch, with no machine-learning libraries.

## Features
- **Students:** 7-step profile wizard, job recommendations with match % and matched/missing skills, PDF resume upload, application tracking
- **Recruiters:** post jobs, view ranked applicants with score breakdowns, shortlist and schedule interviews
- **Admins:** moderate jobs, verify companies, manage users, view analytics and audit logs
- Role-based access control (`student`, `recruiter`, `admin`) with JWT cookies and CSRF protection

## Algorithms (summary)
- **Job recommendation:** TF-IDF + cosine similarity, combined with education, experience and preference scores
- **Applicant ranking:** weighted sum of Skills 40%, Education 20%, Experience 15%, Projects 15%, Certifications 10%

Formulas, pseudocode and sample calculations: [docs/algorithm-documentation.md](docs/algorithm-documentation.md)

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, Recharts
- **Backend:** Node.js, Express, JWT, bcrypt, Joi, Multer, Nodemailer
- **Database:** MySQL (XAMPP)
- **Testing:** Jest, Supertest, Vitest, React Testing Library

## Getting Started

**Requirements:** Node.js 20+, XAMPP with MySQL running on port 3306

1. Start MySQL in the XAMPP Control Panel.
2. Copy `backend/.env.example` to `backend/.env` and check the database settings (`DB_NAME=student_job_portal`). Set `JWT_SECRET` to a long random value.
3. Install dependencies:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
4. Create and seed the database:
   ```bash
   cd backend
   npm run db:init
   npm run db:seed
   ```
5. Run the app in two terminals:
   ```bash
   cd backend && npm run dev     # API on http://localhost:5000
   cd frontend && npm run dev    # App on http://localhost:5173
   ```

The seed script creates sample accounts for each role. See `backend/database/seed.js` for the details.

## Testing
```bash
cd backend && npm test
cd frontend && npm test
```

## Troubleshooting
- **`ECONNREFUSED`:** start MySQL in XAMPP and check `DB_HOST` and `DB_PORT` in `.env`.
- **Empty jobs or recommendations:** run `npm run db:init` then `npm run db:seed` in `backend/`.
- **Frontend build fails with a Rollup error on Windows:** `frontend/package.json` maps `rollup` to `@rollup/wasm-node` (a 4.x version, as Vite 7 requires) for machines where native binaries are blocked.

## Project Structure
```text
backend/    Express API, algorithms (src/algorithms), database scripts
frontend/   React app (src/modules for student, recruiter, admin)
docs/       Architecture, database design, API and algorithm documentation
```

## License
Created for academic purposes as part of a BCA 6th semester course.