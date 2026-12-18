const { preprocessText, computeTF, computeIDF, buildTfIdfVector } = require('../src/algorithms/jobRecommendation/tfidf');
const { cosineSimilarity } = require('../src/algorithms/jobRecommendation/cosineSimilarity');
const { scoreJobsForStudent } = require('../src/algorithms/jobRecommendation/recommendationEngine');
const { rankApplicantsForJob } = require('../src/algorithms/applicantRanking/rankingEngine');

describe('Algorithm 1: Content-Based Job Recommendation (TF-IDF & Cosine Similarity)', () => {
  const sampleStudent = {
    profile: {
      headline: 'Full-Stack React and Node.js Developer',
      bio: 'Building web applications with React, Express, and MySQL.',
      preferred_job_type: 'internship',
      preferred_work_mode: 'hybrid',
      preferred_location: 'Kathmandu',
      preferred_categories: 'Software Engineering',
    },
    skills: [
      { name: 'React' },
      { name: 'Node.js' },
      { name: 'JavaScript' },
      { name: 'MySQL' },
    ],
    education: [{ degree_level: 'bachelor', degree_title: 'BCA', field_of_study: 'Computer Applications' }],
    projects: [{ title: 'Job Portal', technologies_used: 'React Node.js MySQL', description: 'Web portal' }],
    certifications: [],
    experiences: [{ job_title: 'Web Intern', start_date: '2025-01-01', end_date: '2025-07-01' }],
  };

  const futureDate = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10);
  const pastDate = new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10);

  test('handles zero-vector cosine similarity safely', () => {
    const emptyVec = new Map();
    const nonEmptyVec = new Map([['react', 0.5]]);
    expect(cosineSimilarity(emptyVec, nonEmptyVec)).toBe(0);
    expect(cosineSimilarity(emptyVec, emptyVec)).toBe(0);
  });

  test('computes TF-IDF vectors and ranks exact match > partial match > no match', () => {
    const jobs = [
      {
        id: 1,
        title: 'React & Node.js Full-Stack Intern',
        category_name: 'Software Engineering',
        description: 'Build web apps using React, Node.js, JavaScript and MySQL.',
        required_education: 'bachelor',
        required_experience_years: 0,
        job_type: 'internship',
        work_mode: 'hybrid',
        location: 'Kathmandu',
        status: 'published',
        application_deadline: futureDate,
        skills: [
          { name: 'React', requirement_type: 'required' },
          { name: 'Node.js', requirement_type: 'required' },
          { name: 'JavaScript', requirement_type: 'required' },
          { name: 'MySQL', requirement_type: 'required' },
        ],
      },
      {
        id: 2,
        title: 'Frontend React & Tailwind Intern',
        category_name: 'Software Engineering',
        description: 'UI development with React, Figma, and CSS.',
        required_education: 'bachelor',
        required_experience_years: 0,
        job_type: 'internship',
        work_mode: 'remote',
        location: 'Pokhara',
        status: 'published',
        application_deadline: futureDate,
        skills: [
          { name: 'React', requirement_type: 'required' },
          { name: 'Figma', requirement_type: 'required' },
        ],
      },
      {
        id: 3,
        title: 'Chartered Accounting Audit Trainee',
        category_name: 'Finance',
        description: 'Tax auditing, ledger reconciliation, and IFRS reporting.',
        required_education: 'master',
        required_experience_years: 3,
        job_type: 'full_time',
        work_mode: 'onsite',
        location: 'Birgunj',
        status: 'published',
        application_deadline: futureDate,
        skills: [
          { name: 'Auditing', requirement_type: 'required' },
          { name: 'IFRS', requirement_type: 'required' },
        ],
      },
    ];

    const recs = scoreJobsForStudent(sampleStudent, jobs);
    expect(recs).toHaveLength(3);
    expect(recs[0].jobId).toBe(1);
    expect(recs[1].jobId).toBe(2);
    expect(recs[2].jobId).toBe(3);
    expect(recs[0].finalScore).toBeGreaterThan(recs[1].finalScore);
    expect(recs[1].finalScore).toBeGreaterThan(recs[2].finalScore);
    expect(recs[0].matchedSkills).toEqual(['React', 'Node.js', 'JavaScript', 'MySQL']);
    expect(recs[1].missingSkills).toContain('Figma');
    expect(recs[2].matchedSkills).toHaveLength(0);
  });

  test('handles empty student profile and empty job requirements gracefully', () => {
    const emptyStudent = { profile: {}, skills: [], education: [], projects: [], certifications: [], experiences: [] };
    const job = {
      id: 10,
      title: 'General Trainee',
      description: '',
      required_education: 'any',
      required_experience_years: 0,
      job_type: 'internship',
      work_mode: 'onsite',
      location: 'Kathmandu',
      status: 'published',
      application_deadline: futureDate,
      skills: [],
    };
    const recs = scoreJobsForStudent(emptyStudent, [job]);
    expect(recs).toHaveLength(1);
    expect(recs[0].textSimilarityScore).toBe(0);
    expect(recs[0].finalScore).toBeGreaterThanOrEqual(0);
    expect(recs[0].finalScore).toBeLessThanOrEqual(100);
  });

  test('excludes expired, unpublished, and already-applied jobs', () => {
    const jobs = [
      { id: 1, title: 'Expired', status: 'published', application_deadline: pastDate, skills: [] },
      { id: 2, title: 'Draft', status: 'draft', application_deadline: futureDate, skills: [] },
      { id: 3, title: 'Already Applied', status: 'published', application_deadline: futureDate, skills: [] },
      { id: 4, title: 'Eligible', status: 'published', application_deadline: futureDate, skills: [] },
    ];
    const recs = scoreJobsForStudent(sampleStudent, jobs, { appliedJobIds: new Set([3]) });
    expect(recs.map((r) => r.jobId)).toEqual([4]);
  });

  test('normalizes and tokenizes technical text accurately', () => {
    const tokens = preprocessText('Looking for Node.js, C++, and React.js skills!');
    expect(tokens).toContain('nodejs');
    expect(tokens).toContain('cplusplus');
    expect(tokens).toContain('react');
    const tf = computeTF(tokens);
    expect(tf.get('nodejs')).toBeGreaterThan(0);
    const idf = computeIDF([tokens, ['python', 'django']]);
    const vec = buildTfIdfVector(tokens, idf);
    expect(vec.size).toBeGreaterThan(0);
  });
});

describe('Algorithm 2: Weighted Multi-Criteria Applicant Ranking', () => {
  const job = {
    id: 100,
    title: 'Full-Stack React & Node.js Developer',
    category_name: 'Software Engineering',
    required_education: 'bachelor',
    required_experience_years: 1,
    skills: [
      { name: 'React', requirement_type: 'required' },
      { name: 'Node.js', requirement_type: 'required' },
      { name: 'MySQL', requirement_type: 'preferred' },
    ],
  };

  test('ranks perfect, partial, and weak candidates in descending order', () => {
    const perfect = {
      applicationId: 1,
      studentId: 1,
      appliedAt: '2026-12-01T10:00:00Z',
      profile: { github_url: 'https://github.com/perfect' },
      skills: [
        { name: 'React', proficiency: 'expert' },
        { name: 'Node.js', proficiency: 'expert' },
        { name: 'MySQL', proficiency: 'advanced' },
      ],
      education: [{ degree_level: 'bachelor', gpa: 3.9, max_gpa: 4.0 }],
      experiences: [{ job_title: 'React Node.js Developer', start_date: '2025-01-01', end_date: '2026-06-01' }],
      projects: [
        { title: 'React Node.js Portal', technologies_used: 'React Node.js MySQL', description: 'Full stack app' },
        { title: 'API Gateway', technologies_used: 'Node.js', description: 'Backend' },
        { title: 'Admin UI', technologies_used: 'React', description: 'Frontend' },
      ],
      certifications: [
        { name: 'React Full-Stack Developer', issuing_organization: 'Meta' },
        { name: 'Node.js Services', issuing_organization: 'OpenJS' },
      ],
    };

    const partial = {
      applicationId: 2,
      studentId: 2,
      appliedAt: '2026-12-02T10:00:00Z',
      profile: {},
      skills: [{ name: 'React', proficiency: 'intermediate' }],
      education: [{ degree_level: 'bachelor', gpa: 3.2, max_gpa: 4.0 }],
      experiences: [],
      projects: [{ title: 'UI Demo', technologies_used: 'React', description: 'Frontend' }],
      certifications: [],
    };

    const weak = {
      applicationId: 3,
      studentId: 3,
      appliedAt: '2026-12-03T10:00:00Z',
      profile: {},
      skills: [],
      education: [{ degree_level: 'high_school', gpa: 2.5, max_gpa: 4.0 }],
      experiences: [],
      projects: [],
      certifications: [],
    };

    const ranked = rankApplicantsForJob(job, [weak, partial, perfect]);
    expect(ranked.map((r) => r.applicationId)).toEqual([1, 2, 3]);
    expect(ranked[0].rankPosition).toBe(1);
    expect(ranked[1].rankPosition).toBe(2);
    expect(ranked[2].rankPosition).toBe(3);
    expect(ranked[0].finalScore).toBeGreaterThan(85);
    expect(ranked[1].finalScore).toBeGreaterThan(ranked[2].finalScore);
    expect(ranked[0].matchedSkills).toEqual(['React', 'Node.js', 'MySQL']);
    expect(ranked[1].missingSkills).toContain('Node.js');
  });

  test('differentiates education/experience levels and applies deterministic tie-breakers', () => {
    const baseApplicant = {
      profile: {},
      skills: [{ name: 'React', proficiency: 'intermediate' }],
      education: [{ degree_level: 'bachelor', gpa: 3.5, max_gpa: 4.0 }],
      experiences: [],
      projects: [],
      certifications: [],
    };

    const earlier = { ...baseApplicant, applicationId: 10, studentId: 10, appliedAt: '2026-12-01T08:00:00Z' };
    const later = { ...baseApplicant, applicationId: 11, studentId: 11, appliedAt: '2026-12-02T08:00:00Z' };

    const rankedTied = rankApplicantsForJob(job, [later, earlier]);
    expect(rankedTied[0].finalScore).toBe(rankedTied[1].finalScore);
    expect(rankedTied[0].applicationId).toBe(10);

    const higherEdu = {
      ...baseApplicant,
      applicationId: 12,
      studentId: 12,
      education: [{ degree_level: 'master', gpa: 3.9, max_gpa: 4.0 }],
      experiences: [{ job_title: 'React Developer', start_date: '2024-01-01', end_date: '2025-06-01' }],
    };
    const diffRanked = rankApplicantsForJob(job, [earlier, higherEdu]);
    expect(diffRanked[0].applicationId).toBe(12);
    expect(diffRanked[0].educationScore).toBeGreaterThan(diffRanked[1].educationScore);
    expect(diffRanked[0].experienceScore).toBeGreaterThan(diffRanked[1].experienceScore);
  });
});
