-- ============================================================================
-- Baseline Seed SQL for Smart Student Job Portal
-- Note: For complete demo dataset with bcrypt-hashed user accounts and
-- live-computed TF-IDF recommendations & applicant rankings, run:
--   cd backend && npm run db:seed
-- ============================================================================

USE `student_job_portal`;

INSERT IGNORE INTO `job_categories` (`name`, `slug`, `description`, `icon`, `is_active`) VALUES
('Software Engineering', 'software-engineering', 'Full-stack, backend, and frontend development roles', 'Code2', 1),
('Data Science & AI', 'data-science-ai', 'Machine learning, analytics, and data engineering', 'BarChart3', 1),
('UI/UX & Product Design', 'ui-ux-product-design', 'User interface, prototyping, and product design', 'Palette', 1),
('Cloud & DevOps', 'cloud-devops', 'Infrastructure, CI/CD, Linux, and cloud operations', 'Cloud', 1),
('Cybersecurity', 'cybersecurity', 'Application security, SOC, and network defense', 'Shield', 1),
('Mobile App Development', 'mobile-app-development', 'Android, iOS, React Native, and Flutter roles', 'Smartphone', 1),
('QA & Software Testing', 'qa-software-testing', 'Manual, automated, and API quality assurance', 'CheckSquare', 1),
('Digital Marketing & Growth', 'digital-marketing-growth', 'SEO, content strategy, and product analytics', 'TrendingUp', 1);

INSERT IGNORE INTO `skills` (`name`, `slug`, `category`, `is_active`) VALUES
('JavaScript', 'javascript', 'programming', 1),
('TypeScript', 'typescript', 'programming', 1),
('Python', 'python', 'programming', 1),
('Java', 'java', 'programming', 1),
('C++', 'cpp', 'programming', 1),
('React', 'react', 'web', 1),
('Node.js', 'nodejs', 'web', 1),
('Express.js', 'expressjs', 'web', 1),
('MySQL', 'mysql', 'database', 1),
('PostgreSQL', 'postgresql', 'database', 1),
('SQL', 'sql', 'database', 1),
('Docker', 'docker', 'cloud_devops', 1),
('AWS', 'aws', 'cloud_devops', 1),
('Linux', 'linux', 'cloud_devops', 1),
('Git', 'git', 'cloud_devops', 1),
('Machine Learning', 'machine-learning', 'data_ai', 1),
('Figma', 'figma', 'design', 1),
('Communication', 'communication', 'soft_skill', 1),
('Problem Solving', 'problem-solving', 'soft_skill', 1);

INSERT IGNORE INTO `system_settings` (`setting_key`, `setting_value`, `description`) VALUES
('platform_name', 'Smart Student Job Portal', 'Public site branding name'),
('support_email', 'support@smartportal.edu', 'Support contact address'),
('auto_approve_jobs', 'false', 'Whether newly submitted recruiter jobs auto-publish');
