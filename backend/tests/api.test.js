const request = require('supertest');
const path = require('path');
const fs = require('fs');
const app = require('../src/app');
const db = require('../src/config/db');

describe('Backend REST API Integration Tests (Express + MySQL)', () => {
  const uniqueSuffix = Date.now();
  const studentEmail = `test.student.${uniqueSuffix}@example.com`;
  const recruiterEmail = `test.recruiter.${uniqueSuffix}@example.com`;
  const password = 'Password@123';

  let studentToken = '';
  let recruiterToken = '';
  let adminToken = '';
  let createdJobId = null;
  let createdApplicationId = null;
  let testCategoryId = 1;
  let testSkillId = 1;

  beforeAll(async () => {
    // Login seeded admin
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@smartportal.com', password });
    adminToken = adminRes.body.data.token;

    const catsRes = await request(app).get('/api/jobs/categories');
    if (catsRes.body.data?.length) testCategoryId = catsRes.body.data[0].id;
    const skillsRes = await request(app).get('/api/jobs/skills');
    if (skillsRes.body.data?.length) testSkillId = skillsRes.body.data[0].id;
  });

  afterAll(async () => {
    // Clean up test-created users & job
    if (createdJobId) {
      await db.query('DELETE FROM jobs WHERE id = ?', [createdJobId]);
    }
    await db.query('DELETE FROM users WHERE email IN (?, ?)', [studentEmail, recruiterEmail]);
    await db.pool.end();
  });

  test('rejects admin role during public registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'Hacker',
      email: `bad.${uniqueSuffix}@example.com`,
      password,
      role: 'admin',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('registers a student and recruiter and prevents duplicate email', async () => {
    const stRes = await request(app).post('/api/auth/register').send({
      full_name: 'Integration Test Student',
      email: studentEmail,
      password,
      role: 'student',
    });
    expect(stRes.status).toBe(201);
    expect(stRes.body.data.user.role).toBe('student');
    expect(stRes.body.data.user.studentProfile.is_profile_completed).toBe(0);
    studentToken = stRes.body.data.token;

    const dupRes = await request(app).post('/api/auth/register').send({
      full_name: 'Duplicate Student',
      email: studentEmail,
      password,
      role: 'student',
    });
    expect(dupRes.status).toBe(409);

    const recRes = await request(app).post('/api/auth/register').send({
      full_name: 'Integration Test Recruiter',
      email: recruiterEmail,
      password,
      role: 'recruiter',
      company_name: `Test Corp ${uniqueSuffix}`,
      designation: 'HR Lead',
    });
    expect(recRes.status).toBe(201);
    recruiterToken = recRes.body.data.token;
  });

  test('enforces role-based authorization on protected endpoints', async () => {
    const unauth = await request(app).get('/api/student/profile');
    expect(unauth.status).toBe(401);

    const studentHitsAdmin = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentHitsAdmin.status).toBe(403);

    const studentHitsRecruiter = await request(app)
      .get('/api/recruiter/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentHitsRecruiter.status).toBe(403);
  });

  test('updates student profile, adds skill & education, and validates file upload types', async () => {
    const profRes = await request(app)
      .put('/api/student/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        phone: '+977-9800001111',
        city: 'Kathmandu',
        headline: 'BCA Student React Developer',
        bio: 'Building full-stack JavaScript applications and RESTful services.',
      });
    expect(profRes.status).toBe(200);
    expect(profRes.body.data.completion.steps[1]).toBe(true);

    const eduRes = await request(app)
      .post('/api/student/education')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        degree_level: 'bachelor',
        degree_title: 'BCA',
        field_of_study: 'Computer Applications',
        institution: 'Tribhuvan University',
        start_year: 2023,
        gpa: 3.7,
        max_gpa: 4.0,
      });
    expect(eduRes.status).toBe(201);

    const skillRes = await request(app)
      .post('/api/student/skills')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ skill_id: testSkillId, proficiency: 'advanced' });
    expect(skillRes.status).toBe(201);

    // Reject non-PDF executable/text file on resume upload
    const badFilePath = path.join(__dirname, 'temp_bad.exe');
    fs.writeFileSync(badFilePath, 'MZ-fake-exe');
    const badUpload = await request(app)
      .post('/api/student/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('resume', badFilePath);
    fs.unlinkSync(badFilePath);
    expect(badUpload.status).toBe(400);

    // Accept valid PDF upload
    const pdfPath = path.join(__dirname, 'temp_valid.pdf');
    fs.writeFileSync(pdfPath, '%PDF-1.4\n%%EOF');
    const goodUpload = await request(app)
      .post('/api/student/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('resume', pdfPath);
    fs.unlinkSync(pdfPath);
    expect(goodUpload.status).toBe(201);
  });

  test('recruiter creates job, admin approves job, student gets recommendations, applies (no duplicates), and recruiter ranks & updates status', async () => {
    const futureDeadline = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const createJobRes = await request(app)
      .post('/api/recruiter/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        title: `Test Full-Stack Intern ${uniqueSuffix}`,
        category_id: testCategoryId,
        description: 'Build modern React and Node.js applications with relational MySQL databases.',
        required_education: 'bachelor',
        required_experience_years: 0,
        job_type: 'internship',
        work_mode: 'hybrid',
        location: 'Kathmandu',
        salary_min: 18000,
        salary_max: 25000,
        application_deadline: futureDeadline,
        required_skills: [testSkillId],
      });
    expect(createJobRes.status).toBe(201);
    createdJobId = createJobRes.body.data.id;

    // Admin approves the job
    const approveRes = await request(app)
      .put(`/api/admin/jobs/${createdJobId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'published', admin_remarks: 'Approved in integration test' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe('published');

    // Student gets personalized recommendations
    const recListRes = await request(app)
      .get('/api/recommendations')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(recListRes.status).toBe(200);
    expect(Array.isArray(recListRes.body.data)).toBe(true);
    expect(recListRes.body.data.length).toBeGreaterThan(0);

    // Student applies for job
    const applyRes = await request(app)
      .post(`/api/jobs/${createdJobId}/apply`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ cover_letter: 'I am excited to contribute to your engineering team.' });
    expect(applyRes.status).toBe(201);
    createdApplicationId = applyRes.body.data.id;

    // Duplicate application prevented
    const dupApplyRes = await request(app)
      .post(`/api/jobs/${createdJobId}/apply`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ cover_letter: 'Duplicate attempt' });
    expect(dupApplyRes.status).toBe(409);

    // Recruiter views rankings
    const rankRes = await request(app)
      .get(`/api/recruiter/jobs/${createdJobId}/rankings`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(rankRes.status).toBe(200);
    expect(rankRes.body.data.rankings.length).toBe(1);
    expect(rankRes.body.data.rankings[0].rank_position).toBe(1);

    // Recruiter updates application status to shortlisted
    const statusRes = await request(app)
      .put(`/api/recruiter/applications/${createdApplicationId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'shortlisted', remarks: 'Strong technical profile' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.application.status).toBe('shortlisted');
  });
});
