const path = require('path');
const fs = require('fs');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const db = require('../src/config/db');
const env = require('../src/config/env');
const { uniqueSlug } = require('../src/utils/slugify');
const { recalculateForStudent } = require('../src/algorithms/jobRecommendation/recommendationEngine');
const { recalculateRankingsForJob } = require('../src/algorithms/applicantRanking/rankingEngine');

const CATEGORIES = [
  { name: 'Software Engineering', description: 'Full-stack, backend, and frontend development roles', icon: 'Code2' },
  { name: 'Data Science & AI', description: 'Machine learning, analytics, and data engineering', icon: 'BarChart3' },
  { name: 'UI/UX & Product Design', description: 'User interface, prototyping, and product design', icon: 'Palette' },
  { name: 'Cloud & DevOps', description: 'Infrastructure, CI/CD, Linux, and cloud operations', icon: 'Cloud' },
  { name: 'Cybersecurity', description: 'Application security, SOC, and network defense', icon: 'Shield' },
  { name: 'Mobile App Development', description: 'Android, iOS, React Native, and Flutter roles', icon: 'Smartphone' },
  { name: 'QA & Software Testing', description: 'Manual, automated, and API quality assurance', icon: 'CheckSquare' },
  { name: 'Digital Marketing & Growth', description: 'SEO, content strategy, and product analytics', icon: 'TrendingUp' },
];

const SKILLS = [
  { name: 'JavaScript', category: 'programming' },
  { name: 'TypeScript', category: 'programming' },
  { name: 'Python', category: 'programming' },
  { name: 'Java', category: 'programming' },
  { name: 'C++', category: 'programming' },
  { name: 'React', category: 'web' },
  { name: 'Node.js', category: 'web' },
  { name: 'Express.js', category: 'web' },
  { name: 'Next.js', category: 'web' },
  { name: 'Tailwind CSS', category: 'web' },
  { name: 'HTML5', category: 'web' },
  { name: 'CSS3', category: 'web' },
  { name: 'REST APIs', category: 'web' },
  { name: 'MySQL', category: 'database' },
  { name: 'PostgreSQL', category: 'database' },
  { name: 'SQL', category: 'database' },
  { name: 'Redis', category: 'database' },
  { name: 'Docker', category: 'cloud_devops' },
  { name: 'AWS', category: 'cloud_devops' },
  { name: 'Linux', category: 'cloud_devops' },
  { name: 'Git', category: 'cloud_devops' },
  { name: 'CI/CD', category: 'cloud_devops' },
  { name: 'Machine Learning', category: 'data_ai' },
  { name: 'Pandas', category: 'data_ai' },
  { name: 'Data Analysis', category: 'data_ai' },
  { name: 'Power BI', category: 'data_ai' },
  { name: 'Figma', category: 'design' },
  { name: 'UI/UX Design', category: 'design' },
  { name: 'Flutter', category: 'programming' },
  { name: 'React Native', category: 'web' },
  { name: 'Jest', category: 'web' },
  { name: 'Selenium', category: 'web' },
  { name: 'Communication', category: 'soft_skill' },
  { name: 'Problem Solving', category: 'soft_skill' },
  { name: 'Teamwork', category: 'soft_skill' },
];

const COMPANIES = [
  {
    name: 'Himalayan Cloud Labs',
    industry: 'Cloud & SaaS',
    website: 'https://himalayancloud.example.com',
    size_range: '51-200 employees',
    founded_year: 2019,
    headquarters: 'Kathmandu, Nepal',
    description: 'Enterprise SaaS and cloud-native web platform builder hiring top BCA & CS graduates.',
    verified: true,
  },
  {
    name: 'Everest FinTech Solutions',
    industry: 'Financial Technology',
    website: 'https://everestfintech.example.com',
    size_range: '51-200 employees',
    founded_year: 2018,
    headquarters: 'Lalitpur, Nepal',
    description: 'Digital payments, banking APIs, and secure web infrastructure.',
    verified: true,
  },
  {
    name: 'Pokhara AI Studio',
    industry: 'Artificial Intelligence',
    website: 'https://pokharaai.example.com',
    size_range: '11-50 employees',
    founded_year: 2022,
    headquarters: 'Pokhara, Nepal',
    description: 'Applied machine learning, NLP, and business intelligence solutions.',
    verified: true,
  },
  {
    name: 'Kathmandu Pixel Works',
    industry: 'Design & Digital Products',
    website: 'https://ktmpixel.example.com',
    size_range: '11-50 employees',
    founded_year: 2020,
    headquarters: 'Kathmandu, Nepal',
    description: 'Human-centered product design, mobile apps, and frontend engineering.',
    verified: true,
  },
  {
    name: 'Sagarmatha Cyber Defense',
    industry: 'Cybersecurity',
    website: 'https://sagarmathasec.example.com',
    size_range: '11-50 employees',
    founded_year: 2021,
    headquarters: 'Kathmandu, Nepal',
    description: 'Penetration testing, cloud security, and automated QA assurance.',
    verified: true,
  },
  {
    name: 'Apex Student Ventures',
    industry: 'EdTech',
    website: 'https://apexedtech.example.com',
    size_range: '1-10 employees',
    founded_year: 2024,
    headquarters: 'Bhaktapur, Nepal',
    description: 'Early-stage EdTech startup building learning tools for university students.',
    verified: false,
  },
];

const STUDENT_PROFILES_SEED = [
  {
    full_name: 'Aarav Shrestha',
    email: 'student@smartportal.com',
    headline: 'BCA Final Year | Full-Stack JavaScript & MySQL Developer',
    city: 'Kathmandu',
    bio: 'Passionate full-stack developer specializing in React, Node.js, Express, and relational MySQL architecture. Built academic recommendation and e-commerce systems.',
    prefType: 'internship',
    prefMode: 'hybrid',
    prefLoc: 'Kathmandu',
    prefCat: 'Software Engineering',
    degree: { level: 'bachelor', title: 'Bachelor of Computer Application (BCA)', field: 'Computer Applications', inst: 'Tribhuvan University', gpa: 3.78 },
    skills: [
      ['JavaScript', 'expert'], ['React', 'advanced'], ['Node.js', 'advanced'], ['Express.js', 'advanced'],
      ['MySQL', 'advanced'], ['Tailwind CSS', 'advanced'], ['REST APIs', 'advanced'], ['Git', 'intermediate'], ['Problem Solving', 'advanced'],
    ],
    projects: [
      { title: 'Smart Student Job Portal', tech: 'React, Node.js, Express, MySQL, TF-IDF', desc: 'Algorithmic recruitment web app using TF-IDF cosine similarity and weighted applicant scoring.' },
      { title: 'Campus Library Management API', tech: 'Node.js, MySQL, JWT, REST APIs', desc: 'Role-based RESTful API for book reservations and fine tracking.' },
    ],
    certs: [{ name: 'Meta Front-End Developer Certificate', org: 'Coursera' }, { name: 'SQL & Relational Databases', org: 'IBM' }],
    exp: [{ title: 'Web Development Intern', company: 'Kathmandu Tech Hub', type: 'internship', start: '2025-06-01', end: '2025-09-01' }],
  },
  {
    full_name: 'Ananya Koirala',
    email: 'ananya.koirala@student.edu',
    headline: 'Data Science & Python Enthusiast | BSc CSIT',
    city: 'Lalitpur',
    bio: 'Focused on Python, Pandas, Machine Learning, SQL, and interactive analytics dashboards.',
    prefType: 'internship',
    prefMode: 'remote',
    prefLoc: 'Lalitpur',
    prefCat: 'Data Science & AI',
    degree: { level: 'bachelor', title: 'BSc CSIT', field: 'Computer Science', inst: 'Tribhuvan University', gpa: 3.85 },
    skills: [['Python', 'expert'], ['Machine Learning', 'advanced'], ['Pandas', 'advanced'], ['Data Analysis', 'advanced'], ['SQL', 'intermediate'], ['Power BI', 'intermediate'], ['Git', 'intermediate']],
    projects: [{ title: 'Student Dropout Predictor', tech: 'Python, Pandas, Machine Learning', desc: 'Classification pipeline predicting academic retention with 89% accuracy.' }],
    certs: [{ name: 'Machine Learning Specialization', org: 'DeepLearning.AI' }],
    exp: [{ title: 'Data Analyst Intern', company: 'Nepal Insights', type: 'internship', start: '2025-07-01', end: '2025-10-01' }],
  },
  {
    full_name: 'Bikash Gurung',
    email: 'bikash.gurung@student.edu',
    headline: 'UI/UX Designer & Frontend Developer',
    city: 'Pokhara',
    bio: 'Designing accessible, clean SaaS interfaces in Figma and implementing responsive layouts in React and Tailwind CSS.',
    prefType: 'part_time',
    prefMode: 'remote',
    prefLoc: 'Pokhara',
    prefCat: 'UI/UX & Product Design',
    degree: { level: 'bachelor', title: 'BCA', field: 'Computer Applications', inst: 'Pokhara University', gpa: 3.52 },
    skills: [['Figma', 'expert'], ['UI/UX Design', 'advanced'], ['HTML5', 'advanced'], ['CSS3', 'advanced'], ['Tailwind CSS', 'advanced'], ['React', 'intermediate'], ['JavaScript', 'intermediate']],
    projects: [{ title: 'Travel Pokhara Booking UI', tech: 'Figma, React, Tailwind CSS', desc: 'Complete design system and booking prototype.' }],
    certs: [{ name: 'Google UX Design Certificate', org: 'Coursera' }],
    exp: [],
  },
  {
    full_name: 'Deepak Adhikari',
    email: 'deepak.adhikari@student.edu',
    headline: 'DevOps & Cloud Engineering Student',
    city: 'Kathmandu',
    bio: 'Linux administrator and cloud enthusiast working with Docker, AWS, CI/CD pipelines, and Node.js services.',
    prefType: 'full_time',
    prefMode: 'onsite',
    prefLoc: 'Kathmandu',
    prefCat: 'Cloud & DevOps',
    degree: { level: 'bachelor', title: 'BE Computer', field: 'Computer Engineering', inst: 'Kathmandu University', gpa: 3.65 },
    skills: [['Docker', 'advanced'], ['AWS', 'intermediate'], ['Linux', 'expert'], ['CI/CD', 'advanced'], ['Node.js', 'intermediate'], ['Git', 'advanced'], ['Python', 'intermediate']],
    projects: [{ title: 'Zero-Downtime Docker CI Pipeline', tech: 'Docker, Linux, CI/CD', desc: 'Automated test and container deployment workflow.' }],
    certs: [{ name: 'AWS Certified Cloud Practitioner', org: 'Amazon Web Services' }],
    exp: [{ title: 'Systems Intern', company: 'CloudNepal', type: 'internship', start: '2025-05-01', end: '2025-08-15' }],
  },
  {
    full_name: 'Esha Maharjan',
    email: 'esha.maharjan@student.edu',
    headline: 'Backend Java & SQL Engineer',
    city: 'Lalitpur',
    bio: 'Strong foundation in Java, object-oriented design, PostgreSQL, MySQL, and REST API engineering.',
    prefType: 'full_time',
    prefMode: 'hybrid',
    prefLoc: 'Lalitpur',
    prefCat: 'Software Engineering',
    degree: { level: 'bachelor', title: 'BIT', field: 'Information Technology', inst: 'Purbanchal University', gpa: 3.70 },
    skills: [['Java', 'expert'], ['SQL', 'advanced'], ['MySQL', 'advanced'], ['PostgreSQL', 'intermediate'], ['REST APIs', 'advanced'], ['Git', 'intermediate']],
    projects: [{ title: 'Microfinance Ledger System', tech: 'Java, PostgreSQL, REST APIs', desc: 'ACID-compliant transaction processor.' }],
    certs: [{ name: 'Oracle Java Foundations', org: 'Oracle' }],
    exp: [],
  },
  {
    full_name: 'Firoj Tamang',
    email: 'firoj.tamang@student.edu',
    headline: 'Mobile Developer | Flutter & React Native',
    city: 'Kathmandu',
    bio: 'Cross-platform mobile app developer building offline-first apps with Flutter and React Native.',
    prefType: 'internship',
    prefMode: 'onsite',
    prefLoc: 'Kathmandu',
    prefCat: 'Mobile App Development',
    degree: { level: 'bachelor', title: 'BCA', field: 'Computer Applications', inst: 'Tribhuvan University', gpa: 3.45 },
    skills: [['Flutter', 'advanced'], ['React Native', 'intermediate'], ['JavaScript', 'intermediate'], ['REST APIs', 'intermediate'], ['Git', 'intermediate']],
    projects: [{ title: 'Campus Bus Tracker App', tech: 'Flutter, REST APIs', desc: 'Real-time route schedule app for students.' }],
    certs: [],
    exp: [],
  },
  {
    full_name: 'Gaurav Poudel',
    email: 'gaurav.poudel@student.edu',
    headline: 'QA Automation & Testing Specialist',
    city: 'Kathmandu',
    bio: 'Detail-oriented BCA student focused on Selenium, Jest, API testing, and software quality.',
    prefType: 'full_time',
    prefMode: 'hybrid',
    prefLoc: 'Kathmandu',
    prefCat: 'QA & Software Testing',
    degree: { level: 'bachelor', title: 'BCA', field: 'Computer Applications', inst: 'Tribhuvan University', gpa: 3.55 },
    skills: [['Selenium', 'advanced'], ['Jest', 'advanced'], ['JavaScript', 'intermediate'], ['SQL', 'intermediate'], ['Communication', 'advanced']],
    projects: [{ title: 'E-Commerce Automated Test Suite', tech: 'Selenium, Jest, JavaScript', desc: 'End-to-end regression coverage for checkout flows.' }],
    certs: [{ name: 'ISTQB Foundation Prep', org: 'Udemy' }],
    exp: [{ title: 'QA Intern', company: 'VerifyTech', type: 'internship', start: '2025-08-01', end: '2025-11-01' }],
  },
  {
    full_name: 'Hema Thapa',
    email: 'hema.thapa@student.edu',
    headline: 'Full-Stack Next.js & TypeScript Developer',
    city: 'Bhaktapur',
    bio: 'Building fast server-rendered web apps with Next.js, TypeScript, PostgreSQL, and Redis.',
    prefType: 'full_time',
    prefMode: 'remote',
    prefLoc: 'Kathmandu',
    prefCat: 'Software Engineering',
    degree: { level: 'master', title: 'MCA', field: 'Computer Applications', inst: 'Tribhuvan University', gpa: 3.90 },
    skills: [['TypeScript', 'expert'], ['Next.js', 'expert'], ['React', 'expert'], ['Node.js', 'advanced'], ['PostgreSQL', 'advanced'], ['Redis', 'intermediate'], ['Docker', 'intermediate']],
    projects: [{ title: 'SaaS Multi-Tenant Analytics', tech: 'Next.js, TypeScript, PostgreSQL, Redis', desc: 'Real-time dashboard platform.' }],
    certs: [{ name: 'Full Stack Open', org: 'University of Helsinki' }],
    exp: [{ title: 'Junior Frontend Engineer', company: 'PixelCraft', type: 'part_time', start: '2024-09-01', end: '2025-11-01' }],
  },
  {
    full_name: 'Ishan Basnet',
    email: 'ishan.basnet@student.edu',
    headline: 'Junior Cybersecurity Analyst',
    city: 'Kathmandu',
    bio: 'Focused on Linux hardening, Python scripting, network security, and OWASP top-10 auditing.',
    prefType: 'internship',
    prefMode: 'onsite',
    prefLoc: 'Kathmandu',
    prefCat: 'Cybersecurity',
    degree: { level: 'bachelor', title: 'BSc Cybersecurity', field: 'Cybersecurity', inst: 'Coventry Partner College', gpa: 3.60 },
    skills: [['Linux', 'advanced'], ['Python', 'intermediate'], ['SQL', 'intermediate'], ['Problem Solving', 'advanced']],
    projects: [{ title: 'Log Anomaly Scanner', tech: 'Python, Linux', desc: 'Automated SSH brute-force detection script.' }],
    certs: [{ name: 'Google Cybersecurity Certificate', org: 'Coursera' }],
    exp: [],
  },
  {
    full_name: 'Jyoti Rana',
    email: 'jyoti.rana@student.edu',
    headline: 'Frontend React & Tailwind Developer',
    city: 'Lalitpur',
    bio: 'Crafting clean responsive web interfaces with React, JavaScript, HTML5, CSS3, and Figma.',
    prefType: 'internship',
    prefMode: 'hybrid',
    prefLoc: 'Lalitpur',
    prefCat: 'Software Engineering',
    degree: { level: 'bachelor', title: 'BCA', field: 'Computer Applications', inst: 'Tribhuvan University', gpa: 3.40 },
    skills: [['React', 'intermediate'], ['JavaScript', 'intermediate'], ['HTML5', 'advanced'], ['CSS3', 'advanced'], ['Tailwind CSS', 'advanced'], ['Figma', 'intermediate']],
    projects: [{ title: 'Personal Portfolio Builder', tech: 'React, Tailwind CSS', desc: 'Drag-free customizable resume web page.' }],
    certs: [],
    exp: [],
  },
  {
    full_name: 'Kiran Bhandari',
    email: 'kiran.bhandari@student.edu',
    headline: 'C++ & Systems Programming Student',
    city: 'Pokhara',
    bio: 'Algorithmic problem solver with strong C++, Java, and SQL fundamentals.',
    prefType: 'internship',
    prefMode: 'onsite',
    prefLoc: 'Pokhara',
    prefCat: 'Software Engineering',
    degree: { level: 'bachelor', title: 'BE Software', field: 'Software Engineering', inst: 'Pokhara University', gpa: 3.72 },
    skills: [['C++', 'expert'], ['Java', 'intermediate'], ['SQL', 'intermediate'], ['Problem Solving', 'expert'], ['Git', 'intermediate']],
    projects: [{ title: 'Graph Shortest Path Visualizer', tech: 'C++, JavaScript', desc: 'Interactive Dijkstra and A* algorithm demo.' }],
    certs: [],
    exp: [],
  },
  {
    full_name: 'Laxmi KC',
    email: 'laxmi.kc@student.edu',
    headline: 'Business Intelligence & Power BI Intern',
    city: 'Kathmandu',
    bio: 'Turning raw SQL datasets into executive insights using Power BI, Python, and Excel.',
    prefType: 'part_time',
    prefMode: 'hybrid',
    prefLoc: 'Kathmandu',
    prefCat: 'Data Science & AI',
    degree: { level: 'bachelor', title: 'BIM', field: 'Information Management', inst: 'Tribhuvan University', gpa: 3.62 },
    skills: [['Power BI', 'advanced'], ['Data Analysis', 'advanced'], ['SQL', 'advanced'], ['Python', 'beginner'], ['Communication', 'expert']],
    projects: [{ title: 'Retail Sales KPI Dashboard', tech: 'Power BI, SQL', desc: 'Interactive regional revenue tracker.' }],
    certs: [{ name: 'Microsoft Power BI Data Analyst Prep', org: 'LinkedIn Learning' }],
    exp: [],
  },
  {
    full_name: 'Manish Regmi',
    email: 'manish.regmi@student.edu',
    headline: 'Node.js & Express API Developer',
    city: 'Kathmandu',
    bio: 'Backend-focused developer experienced with Node.js, Express.js, MySQL, Redis, and Docker.',
    prefType: 'full_time',
    prefMode: 'onsite',
    prefLoc: 'Kathmandu',
    prefCat: 'Software Engineering',
    degree: { level: 'bachelor', title: 'BCA', field: 'Computer Applications', inst: 'Tribhuvan University', gpa: 3.50 },
    skills: [['Node.js', 'advanced'], ['Express.js', 'advanced'], ['MySQL', 'advanced'], ['JavaScript', 'advanced'], ['Docker', 'beginner'], ['REST APIs', 'advanced']],
    projects: [{ title: 'Multi-Vendor Order API', tech: 'Node.js, Express.js, MySQL', desc: 'JWT-secured backend with pagination and webhooks.' }],
    certs: [],
    exp: [{ title: 'Backend Intern', company: 'NepPay', type: 'internship', start: '2025-04-01', end: '2025-07-01' }],
  },
  {
    full_name: 'Nisha Acharya',
    email: 'nisha.acharya@student.edu',
    headline: 'Digital Growth & Content Marketing Fresher',
    city: 'Kathmandu',
    bio: 'Strong communicator skilled in data analysis, HTML5, and product positioning.',
    prefType: 'part_time',
    prefMode: 'remote',
    prefLoc: 'Kathmandu',
    prefCat: 'Digital Marketing & Growth',
    degree: { level: 'diploma', title: 'Diploma in IT & Management', field: 'IT Management', inst: 'CTEVT', gpa: 3.30 },
    skills: [['Communication', 'expert'], ['Teamwork', 'advanced'], ['Data Analysis', 'intermediate'], ['HTML5', 'beginner']],
    projects: [{ title: 'Campus Tech Fest Campaign', tech: 'Data Analysis, Communication', desc: 'Increased student event signups by 45%.' }],
    certs: [{ name: 'Fundamentals of Digital Marketing', org: 'Google' }],
    exp: [],
  },
  {
    full_name: 'Om Prakash Yadav',
    email: 'om.yadav@student.edu',
    headline: 'Computer Science Fresher Exploring Software Roles',
    city: 'Biratnagar',
    bio: 'Motivated freshman eager to learn web development and databases.',
    prefType: 'internship',
    prefMode: 'remote',
    prefLoc: 'Biratnagar',
    prefCat: 'Software Engineering',
    degree: { level: 'high_school', title: '+2 Science', field: 'Computer Science', inst: 'National Examination Board', gpa: 3.20 },
    skills: [['HTML5', 'beginner'], ['CSS3', 'beginner'], ['Teamwork', 'intermediate']],
    projects: [],
    certs: [],
    exp: [],
  },
];

const JOBS_SEED = [
  { title: 'Full-Stack Web Developer Intern (React & Node.js)', companyIdx: 0, cat: 'Software Engineering', type: 'internship', mode: 'hybrid', loc: 'Kathmandu', edu: 'bachelor', exp: 0, salMin: 18000, salMax: 25000, req: ['JavaScript', 'React', 'Node.js', 'MySQL'], pref: ['Express.js', 'Tailwind CSS', 'REST APIs', 'Git'] },
  { title: 'Junior React Frontend Engineer', companyIdx: 0, cat: 'Software Engineering', type: 'full_time', mode: 'onsite', loc: 'Kathmandu', edu: 'bachelor', exp: 0.5, salMin: 40000, salMax: 60000, req: ['JavaScript', 'React', 'Tailwind CSS', 'HTML5', 'CSS3'], pref: ['TypeScript', 'Next.js', 'Git'] },
  { title: 'Backend Node.js & MySQL Developer', companyIdx: 1, cat: 'Software Engineering', type: 'full_time', mode: 'hybrid', loc: 'Lalitpur', edu: 'bachelor', exp: 0.5, salMin: 45000, salMax: 70000, req: ['Node.js', 'Express.js', 'MySQL', 'REST APIs'], pref: ['Docker', 'Redis', 'Jest'] },
  { title: 'Cloud & DevOps Engineer Intern', companyIdx: 0, cat: 'Cloud & DevOps', type: 'internship', mode: 'onsite', loc: 'Kathmandu', edu: 'bachelor', exp: 0, salMin: 20000, salMax: 28000, req: ['Linux', 'Docker', 'Git'], pref: ['AWS', 'CI/CD', 'Python'] },
  { title: 'Data Science & Machine Learning Intern', companyIdx: 2, cat: 'Data Science & AI', type: 'internship', mode: 'remote', loc: 'Pokhara', edu: 'bachelor', exp: 0, salMin: 20000, salMax: 30000, req: ['Python', 'Machine Learning', 'Pandas', 'SQL'], pref: ['Data Analysis', 'Git'] },
  { title: 'Junior Data Analyst (BI & SQL)', companyIdx: 2, cat: 'Data Science & AI', type: 'full_time', mode: 'hybrid', loc: 'Pokhara', edu: 'bachelor', exp: 0.5, salMin: 38000, salMax: 52000, req: ['SQL', 'Data Analysis', 'Power BI'], pref: ['Python', 'Communication'] },
  { title: 'UI/UX Product Design Intern', companyIdx: 3, cat: 'UI/UX & Product Design', type: 'internship', mode: 'remote', loc: 'Kathmandu', edu: 'bachelor', exp: 0, salMin: 15000, salMax: 22000, req: ['Figma', 'UI/UX Design'], pref: ['HTML5', 'CSS3', 'Tailwind CSS'] },
  { title: 'Part-Time Frontend UI Designer', companyIdx: 3, cat: 'UI/UX & Product Design', type: 'part_time', mode: 'remote', loc: 'Kathmandu', edu: 'any', exp: 0, salMin: 20000, salMax: 30000, req: ['Figma', 'HTML5', 'CSS3', 'Tailwind CSS'], pref: ['React', 'JavaScript'] },
  { title: 'FinTech Java Backend Trainee', companyIdx: 1, cat: 'Software Engineering', type: 'full_time', mode: 'onsite', loc: 'Lalitpur', edu: 'bachelor', exp: 0, salMin: 42000, salMax: 58000, req: ['Java', 'SQL', 'REST APIs'], pref: ['PostgreSQL', 'MySQL', 'Git'] },
  { title: 'QA Automation Engineer (Junior)', companyIdx: 4, cat: 'QA & Software Testing', type: 'full_time', mode: 'hybrid', loc: 'Kathmandu', edu: 'bachelor', exp: 0, salMin: 35000, salMax: 48000, req: ['Selenium', 'Jest', 'JavaScript'], pref: ['SQL', 'CI/CD', 'Communication'] },
  { title: 'Cybersecurity SOC Analyst Intern', companyIdx: 4, cat: 'Cybersecurity', type: 'internship', mode: 'onsite', loc: 'Kathmandu', edu: 'bachelor', exp: 0, salMin: 18000, salMax: 26000, req: ['Linux', 'Python', 'Problem Solving'], pref: ['SQL', 'Docker'] },
  { title: 'Flutter Mobile App Intern', companyIdx: 3, cat: 'Mobile App Development', type: 'internship', mode: 'onsite', loc: 'Kathmandu', edu: 'bachelor', exp: 0, salMin: 16000, salMax: 24000, req: ['Flutter', 'REST APIs', 'Git'], pref: ['React Native', 'Figma'] },
  { title: 'React Native Junior Developer', companyIdx: 5, cat: 'Mobile App Development', type: 'full_time', mode: 'hybrid', loc: 'Bhaktapur', edu: 'bachelor', exp: 0.5, salMin: 36000, salMax: 50000, req: ['React Native', 'JavaScript', 'React', 'REST APIs'], pref: ['TypeScript', 'Git'] },
  { title: 'Next.js & TypeScript Full-Stack Engineer', companyIdx: 0, cat: 'Software Engineering', type: 'full_time', mode: 'remote', loc: 'Kathmandu', edu: 'bachelor', exp: 1, salMin: 60000, salMax: 90000, req: ['TypeScript', 'Next.js', 'React', 'PostgreSQL'], pref: ['Node.js', 'Redis', 'Docker'] },
  { title: 'Python Backend & API Intern', companyIdx: 2, cat: 'Software Engineering', type: 'internship', mode: 'remote', loc: 'Pokhara', edu: 'bachelor', exp: 0, salMin: 18000, salMax: 25000, req: ['Python', 'REST APIs', 'SQL'], pref: ['Docker', 'PostgreSQL'] },
  { title: 'Database Administrator Trainee (MySQL/Postgres)', companyIdx: 1, cat: 'Software Engineering', type: 'internship', mode: 'onsite', loc: 'Lalitpur', edu: 'bachelor', exp: 0, salMin: 18000, salMax: 24000, req: ['MySQL', 'PostgreSQL', 'SQL'], pref: ['Linux', 'Redis'] },
  { title: 'Digital Marketing & Growth Intern', companyIdx: 5, cat: 'Digital Marketing & Growth', type: 'part_time', mode: 'remote', loc: 'Kathmandu', edu: 'any', exp: 0, salMin: 12000, salMax: 18000, req: ['Communication', 'Data Analysis', 'Teamwork'], pref: ['HTML5'] },
  { title: 'AWS Cloud Operations Associate', companyIdx: 0, cat: 'Cloud & DevOps', type: 'full_time', mode: 'hybrid', loc: 'Kathmandu', edu: 'bachelor', exp: 1, salMin: 55000, salMax: 80000, req: ['AWS', 'Docker', 'Linux', 'CI/CD'], pref: ['Python', 'Node.js'] },
  { title: 'Junior C++ Systems Developer', companyIdx: 4, cat: 'Software Engineering', type: 'full_time', mode: 'onsite', loc: 'Kathmandu', edu: 'bachelor', exp: 0, salMin: 45000, salMax: 65000, req: ['C++', 'Linux', 'Problem Solving'], pref: ['Python', 'Git'] },
  { title: 'Product QA & Manual Tester Intern', companyIdx: 5, cat: 'QA & Software Testing', type: 'internship', mode: 'hybrid', loc: 'Bhaktapur', edu: 'diploma', exp: 0, salMin: 14000, salMax: 20000, req: ['Communication', 'Problem Solving'], pref: ['Selenium', 'SQL'] },
  { title: 'Power BI & Reporting Specialist (Part-Time)', companyIdx: 1, cat: 'Data Science & AI', type: 'part_time', mode: 'hybrid', loc: 'Lalitpur', edu: 'bachelor', exp: 0, salMin: 22000, salMax: 32000, req: ['Power BI', 'SQL', 'Data Analysis'], pref: ['Communication'] },
  { title: 'AI Prompt & NLP Engineering Intern', companyIdx: 2, cat: 'Data Science & AI', type: 'internship', mode: 'remote', loc: 'Pokhara', edu: 'bachelor', exp: 0, salMin: 20000, salMax: 28000, req: ['Python', 'Machine Learning'], pref: ['Pandas', 'REST APIs'] },
  { title: 'Graduate Software Engineer (MERN / SQL)', companyIdx: 1, cat: 'Software Engineering', type: 'full_time', mode: 'onsite', loc: 'Lalitpur', edu: 'bachelor', exp: 0, salMin: 40000, salMax: 55000, req: ['JavaScript', 'React', 'Node.js', 'Express.js', 'MySQL'], pref: ['TypeScript', 'Docker'] },
  { title: 'Security Testing & AppSec Intern', companyIdx: 4, cat: 'Cybersecurity', type: 'internship', mode: 'hybrid', loc: 'Kathmandu', edu: 'bachelor', exp: 0, salMin: 20000, salMax: 28000, req: ['Linux', 'REST APIs', 'Python'], pref: ['JavaScript', 'SQL'] },
  { title: 'Contract Web Accessibility & CSS Specialist', companyIdx: 3, cat: 'UI/UX & Product Design', type: 'contract', mode: 'remote', loc: 'Kathmandu', edu: 'any', exp: 0.5, salMin: 30000, salMax: 45000, req: ['HTML5', 'CSS3', 'Tailwind CSS', 'UI/UX Design'], pref: ['React', 'Figma'] },
  { title: 'Pending Review: Junior Kubernetes Engineer', companyIdx: 0, cat: 'Cloud & DevOps', type: 'full_time', mode: 'hybrid', loc: 'Kathmandu', edu: 'bachelor', exp: 1, salMin: 55000, salMax: 85000, req: ['Docker', 'Linux', 'CI/CD'], pref: ['AWS'], status: 'pending_approval' },
];

async function seedDatabase() {
  console.log('Seeding Smart Student Job Portal database...');
  if (!env.demoPassword) {
    throw new Error('DEMO_USER_PASSWORD must be set in backend/.env before seeding.');
  }
  const passwordHash = await bcrypt.hash(env.demoPassword, 10);

  // Clear existing data cleanly
  await db.query('SET FOREIGN_KEY_CHECKS = 0');
  const tables = [
    'system_settings', 'audit_logs', 'reports', 'notifications', 'applicant_rankings',
    'job_recommendations', 'interviews', 'application_status_history', 'applications',
    'saved_jobs', 'job_skills', 'jobs', 'job_categories', 'recruiter_profiles', 'companies',
    'resumes', 'experiences', 'certifications', 'projects', 'student_skills', 'skills',
    'education', 'student_profiles', 'users',
  ];
  for (const t of tables) {
    await db.query(`TRUNCATE TABLE \`${t}\``);
  }
  await db.query('SET FOREIGN_KEY_CHECKS = 1');

  // 1. Admin User
  const adminRes = await db.query(
    `INSERT INTO users (full_name, email, password_hash, role, status)
     VALUES ('System Administrator', 'admin@smartportal.com', ?, 'admin', 'active')`,
    [passwordHash]
  );
  const adminId = adminRes.insertId;

  // 2. System Settings
  await db.query(
    `INSERT INTO system_settings (setting_key, setting_value, description, updated_by) VALUES
     ('platform_name', 'Smart Student Job Portal', 'Public site branding name', ?),
     ('support_email', 'support@smartportal.edu', 'Support contact address', ?),
     ('auto_approve_jobs', 'false', 'Whether newly submitted recruiter jobs auto-publish', ?)`,
    [adminId, adminId, adminId]
  );

  // 3. Categories & Skills
  const catMap = new Map();
  for (const c of CATEGORIES) {
    const res = await db.query(
      'INSERT INTO job_categories (name, slug, description, icon, is_active) VALUES (?, ?, ?, ?, 1)',
      [c.name, uniqueSlug(c.name), c.description, c.icon]
    );
    catMap.set(c.name, res.insertId);
  }

  const skillMap = new Map();
  for (const s of SKILLS) {
    const res = await db.query(
      'INSERT INTO skills (name, slug, category, is_active) VALUES (?, ?, ?, 1)',
      [s.name, uniqueSlug(s.name), s.category]
    );
    skillMap.set(s.name, res.insertId);
  }

  // 4. Recruiters & Companies (4 recruiters, 6 companies)
  const recruiterSeeds = [
    { full_name: 'Priya Adhikari', email: 'recruiter@smartportal.com', designation: 'Head of Campus Talent', compIndices: [0, 5] },
    { full_name: 'Suman Rajbhandari', email: 'suman.hr@everestfintech.com', designation: 'Technical Recruiter', compIndices: [1] },
    { full_name: 'Riya Gurung', email: 'riya@pokharaai.com', designation: 'AI Talent Lead', compIndices: [2] },
    { full_name: 'Nabin Tuladhar', email: 'nabin@ktmpixel.com', designation: 'Hiring Manager', compIndices: [3, 4] },
  ];

  const companyIds = [];
  const recruiterIdsByCompany = new Map();

  // Create recruiters first, then companies linked
  const recruiterRecords = [];
  for (const r of recruiterSeeds) {
    const uRes = await db.query(
      `INSERT INTO users (full_name, email, password_hash, role, status) VALUES (?, ?, ?, 'recruiter', 'active')`,
      [r.full_name, r.email, passwordHash]
    );
    const rpRes = await db.query(
      `INSERT INTO recruiter_profiles (user_id, designation, phone, is_verified) VALUES (?, ?, '+977-9801000001', 1)`,
      [uRes.insertId, r.designation]
    );
    recruiterRecords.push({ userId: uRes.insertId, recruiterId: rpRes.insertId, compIndices: r.compIndices });
  }

  for (let i = 0; i < COMPANIES.length; i++) {
    const comp = COMPANIES[i];
    const owner = recruiterRecords.find((rr) => rr.compIndices.includes(i)) || recruiterRecords[0];
    const cRes = await db.query(
      `INSERT INTO companies (name, slug, industry, website, size_range, founded_year, headquarters, description, is_verified, verification_status, created_by_user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        comp.name,
        uniqueSlug(comp.name),
        comp.industry,
        comp.website,
        comp.size_range,
        comp.founded_year,
        comp.headquarters,
        comp.description,
        comp.verified ? 1 : 0,
        comp.verified ? 'verified' : 'pending',
        owner.userId,
      ]
    );
    companyIds.push(cRes.insertId);
    recruiterIdsByCompany.set(i, owner.recruiterId);
    if (owner.compIndices[0] === i) {
      await db.query('UPDATE recruiter_profiles SET company_id = ? WHERE id = ?', [cRes.insertId, owner.recruiterId]);
    }
  }

  // Ensure demo sample PDF exists for seeded resumes
  const resumesDir = path.resolve(__dirname, '../uploads/resumes');
  if (!fs.existsSync(resumesDir)) fs.mkdirSync(resumesDir, { recursive: true });
  const samplePdfName = 'demo-student-resume.pdf';
  const samplePdfPath = path.join(resumesDir, samplePdfName);
  if (!fs.existsSync(samplePdfPath)) {
    fs.writeFileSync(
      samplePdfPath,
      '%PDF-1.4\n1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj\n3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>endobj\nxref\n0 4\n0000000000 65535 f \ntrailer<< /Size 4 /Root 1 0 R >>\nstartxref\n170\n%%EOF'
    );
  }

  // 5. 15 Student Profiles
  const studentProfiles = [];
  for (let i = 0; i < STUDENT_PROFILES_SEED.length; i++) {
    const s = STUDENT_PROFILES_SEED[i];
    const uRes = await db.query(
      `INSERT INTO users (full_name, email, password_hash, role, status) VALUES (?, ?, ?, 'student', 'active')`,
      [s.full_name, s.email, passwordHash]
    );
    const userId = uRes.insertId;

    const spRes = await db.query(
      `INSERT INTO student_profiles
       (user_id, phone, city, country, headline, bio, github_url, portfolio_url,
        preferred_job_type, preferred_work_mode, preferred_location, preferred_categories,
        profile_completion_percentage, current_wizard_step, is_profile_completed)
       VALUES (?, ?, ?, 'Nepal', ?, ?, ?, ?, ?, ?, ?, ?, 100, 7, 1)`,
      [
        userId,
        `+977-9841000${String(i).padStart(3, '0')}`,
        s.city,
        s.headline,
        s.bio,
        `https://github.com/${s.full_name.toLowerCase().replace(/\s+/g, '')}`,
        `https://${s.full_name.toLowerCase().replace(/\s+/g, '')}.dev`,
        s.prefType,
        s.prefMode,
        s.prefLoc,
        s.prefCat,
      ]
    );
    const studentId = spRes.insertId;

    await db.query(
      `INSERT INTO education (student_id, degree_level, degree_title, field_of_study, institution, start_year, end_year, is_current, gpa, max_gpa)
       VALUES (?, ?, ?, ?, ?, 2022, 2026, 1, ?, 4.00)`,
      [studentId, s.degree.level, s.degree.title, s.degree.field, s.degree.inst, s.degree.gpa]
    );

    for (const [skillName, prof] of s.skills) {
      const sid = skillMap.get(skillName);
      if (sid) {
        await db.query(
          `INSERT INTO student_skills (student_id, skill_id, proficiency, years_of_experience) VALUES (?, ?, ?, ?)`,
          [studentId, sid, prof, prof === 'expert' ? 2.5 : prof === 'advanced' ? 1.5 : 0.8]
        );
      }
    }

    for (const proj of s.projects) {
      await db.query(
        `INSERT INTO projects (student_id, title, role, description, technologies_used) VALUES (?, ?, 'Lead Developer', ?, ?)`,
        [studentId, proj.title, proj.desc, proj.tech]
      );
    }

    for (const cert of s.certs) {
      await db.query(
        `INSERT INTO certifications (student_id, name, issuing_organization, issue_date) VALUES (?, ?, ?, '2025-05-15')`,
        [studentId, cert.name, cert.org]
      );
    }

    for (const ex of s.exp) {
      await db.query(
        `INSERT INTO experiences (student_id, job_title, company_name, employment_type, location, start_date, end_date, is_current)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
        [studentId, ex.title, ex.company, ex.type, s.city, ex.start, ex.end]
      );
    }

    const rRes = await db.query(
      `INSERT INTO resumes (student_id, original_filename, stored_filename, file_path, mime_type, file_size_bytes, is_primary)
       VALUES (?, ?, ?, ?, 'application/pdf', 20480, 1)`,
      [studentId, `${s.full_name.replace(/\s+/g, '_')}_Resume.pdf`, samplePdfName, `/uploads/resumes/${samplePdfName}`]
    );

    studentProfiles.push({ studentId, userId, resumeId: rRes.insertId, name: s.full_name });
  }

  // 6. 26 Job Listings
  const jobIds = [];
  const deadlineFuture = new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10);
  for (const j of JOBS_SEED) {
    const recruiterId = recruiterIdsByCompany.get(j.companyIdx);
    const companyId = companyIds[j.companyIdx];
    const categoryId = catMap.get(j.cat);
    const status = j.status || 'published';

    const jRes = await db.query(
      `INSERT INTO jobs
       (recruiter_id, company_id, category_id, title, slug, description, responsibilities,
        required_education, required_experience_years, job_type, work_mode, location,
        salary_min, salary_max, salary_currency, vacancies, application_deadline, status, approved_by, approved_at, views_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NPR', 2, ?, ?, ?, NOW(), ?)`,
      [
        recruiterId,
        companyId,
        categoryId,
        j.title,
        uniqueSlug(j.title),
        `We are seeking motivated students and fresh graduates for the ${j.title} position. You will collaborate with senior engineers on real production systems, write clean maintainable code, and grow through mentorship.`,
        `Build and test features, participate in code reviews, collaborate with product teams, and document technical solutions.`,
        j.edu,
        j.exp,
        j.type,
        j.mode,
        j.loc,
        j.salMin,
        j.salMax,
        deadlineFuture,
        status,
        status === 'published' ? adminId : null,
        Math.floor(Math.random() * 120) + 25,
      ]
    );
    const jobId = jRes.insertId;
    jobIds.push(jobId);

    for (const sName of j.req) {
      const sid = skillMap.get(sName);
      if (sid) {
        await db.query(`INSERT INTO job_skills (job_id, skill_id, requirement_type, weight) VALUES (?, ?, 'required', 1.00)`, [jobId, sid]);
      }
    }
    for (const sName of j.pref) {
      const sid = skillMap.get(sName);
      if (sid) {
        await db.query(`INSERT INTO job_skills (job_id, skill_id, requirement_type, weight) VALUES (?, ?, 'preferred', 0.60)`, [jobId, sid]);
      }
    }
  }

  // 7. 45+ Applications with varied statuses so Ranking Algorithm demonstrates clear score differences
  const appStatuses = ['submitted', 'under_review', 'shortlisted', 'interview_scheduled', 'selected', 'rejected'];
  const applicationPairs = [];

  // Job 0 (Full-Stack React & Node.js Intern) gets 8 diverse candidates for rich ranking demo!
  for (let sIdx = 0; sIdx < 8; sIdx++) {
    applicationPairs.push({ jobIdx: 0, studentIdx: sIdx, status: appStatuses[sIdx % appStatuses.length] });
  }
  // Job 1, 2, 3, 4, 5, 6, 7, 8, 9 get varied applicants (total > 45 applications)
  for (let jIdx = 1; jIdx <= 14; jIdx++) {
    for (let k = 0; k < 3; k++) {
      const sIdx = (jIdx * 3 + k) % studentProfiles.length;
      if (!applicationPairs.some((p) => p.jobIdx === jIdx && p.studentIdx === sIdx)) {
        applicationPairs.push({ jobIdx: jIdx, studentIdx: sIdx, status: appStatuses[(jIdx + k) % appStatuses.length] });
      }
    }
  }

  const jobsWithApps = new Set();
  for (let idx = 0; idx < applicationPairs.length; idx++) {
    const pair = applicationPairs[idx];
    const student = studentProfiles[pair.studentIdx];
    const jobId = jobIds[pair.jobIdx];
    jobsWithApps.add(jobId);

    const aRes = await db.query(
      `INSERT INTO applications (job_id, student_id, resume_id, cover_letter, status, applied_at)
       VALUES (?, ?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL ? DAY))`,
      [
        jobId,
        student.studentId,
        student.resumeId,
        `I am excited to apply for this opportunity and contribute my academic projects and technical skills.`,
        pair.status,
        (idx % 14) + 1,
      ]
    );
    const appId = aRes.insertId;

    await db.query(
      `INSERT INTO application_status_history (application_id, previous_status, new_status, changed_by_user_id, remarks)
       VALUES (?, NULL, 'submitted', ?, 'Application submitted')`,
      [appId, student.userId]
    );

    if (pair.status !== 'submitted') {
      await db.query(
        `INSERT INTO application_status_history (application_id, previous_status, new_status, changed_by_user_id, remarks)
         VALUES (?, 'submitted', ?, ?, 'Reviewed by hiring team')`,
        [appId, pair.status, recruiterRecords[0].userId]
      );
    }

    if (pair.status === 'interview_scheduled') {
      await db.query(
        `INSERT INTO interviews (application_id, scheduled_by_recruiter_id, interview_type, scheduled_at, duration_minutes, meeting_link_or_location, instructions, status)
         VALUES (?, ?, 'online', DATE_ADD(NOW(), INTERVAL 3 DAY), 30, 'https://meet.google.com/demo-interview-room', 'Please be ready to walk through one project.', 'scheduled')`,
        [appId, recruiterRecords[0].recruiterId]
      );
    }
  }

  // 8. Run actual TF-IDF Recommendation Engine for all seeded students
  console.log('Computing real TF-IDF job recommendations for seeded students...');
  for (const st of studentProfiles) {
    await recalculateForStudent(st.studentId, { persist: true });
  }

  // 9. Run actual Weighted Applicant Ranking Engine for all jobs with applications
  console.log('Computing real Weighted Applicant Rankings for jobs...');
  for (const jobId of jobsWithApps) {
    await recalculateRankingsForJob(jobId);
  }

  // 10. Notifications, Reports & Audit Logs
  await db.query(
    `INSERT INTO notifications (user_id, type, title, message, link, is_read) VALUES
     (?, 'welcome', 'Top Matches Ready', 'Your personalized TF-IDF job recommendations have been computed.', '/student/recommendations', 0),
     (?, 'new_applicant', '8 Ranked Applicants Ready', 'Review weighted scores for Full-Stack Web Developer Intern.', '/recruiter/jobs/1/rankings', 0),
     (?, 'job_approval_request', '1 Job Pending Approval', 'Junior Kubernetes Engineer is awaiting moderation.', '/admin/jobs', 0)`,
    [studentProfiles[0].userId, recruiterRecords[0].userId, adminId]
  );

  await db.query(
    `INSERT INTO reports (reporter_user_id, target_type, target_id, reason, description, status)
     VALUES (?, 'job', ?, 'Salary range clarification', 'Demo report entry for admin moderation workflow.', 'pending')`,
    [studentProfiles[1].userId, jobIds[jobIds.length - 2]]
  );

  await db.query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
     VALUES (?, 'SYSTEM_SEEDED', 'database', NULL, '{"students": 15, "jobs": 26}')`,
    [adminId]
  );

  console.log(`Seed complete: ${studentProfiles.length} students, ${recruiterRecords.length} recruiters, ${companyIds.length} companies, ${jobIds.length} jobs, ${applicationPairs.length} applications.`);
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Database seeding failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
