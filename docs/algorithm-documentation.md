# Algorithm Documentation

---

## Algorithm 1: Content-Based Job Recommendation Using TF-IDF and Cosine Similarity

### 1. Objective
Recommend active, non-expired, and unapplied jobs to a student by measuring textual semantic alignment between the student's academic/technical profile and each job's requirements, combined with structured compatibility in education, experience, and preferences.

### 2. Inputs and Outputs
- **Inputs**:
  - **Student Profile**: `headline`, `bio`, `skills` (weighted 2× in text), `education`, `projects`, `certifications`, `experiences`, `preferred_job_type`, `preferred_work_mode`, `preferred_location`, `preferred_categories`.
  - **Candidate Jobs**: Published jobs where `application_deadline >= CURDATE()` and not currently applied to (`status != 'withdrawn'`), containing `title`, `category_name`, `description`, `responsibilities`, `job_skills` (required skills weighted 2× in text), `required_education`, `required_experience_years`, `job_type`, `work_mode`, `location`.
- **Outputs**: Sorted list (descending by `finalScore`) containing `finalScore` (0–100), component scores, `matchedSkills`, `missingSkills`, `recommendationCategory`, and human-readable `explanation`.

### 3. Mathematical Formulas
1. **Term Frequency (TF)**:
   $$\text{TF}(t, d) = \frac{\text{count}(t, d)}{|d|}$$
2. **Smoothed Inverse Document Frequency (IDF)**:
   $$\text{IDF}(t, D) = \ln\left(\frac{N + 1}{\text{df}(t) + 1}\right) + 1$$
   where $N$ is total documents (student profile + $M$ jobs) and $\text{df}(t)$ is documents containing term $t$. Smooth IDF prevents zero weights in small corpora.
3. **TF-IDF Weight**:
   $$w_{t,d} = \text{TF}(t, d) \times \text{IDF}(t, D)$$
4. **Cosine Similarity**:
   $$\text{sim}(S, J) = \frac{\sum_{t} w_{t,S} \cdot w_{t,J}}{\sqrt{\sum_{t} w_{t,S}^2} \cdot \sqrt{\sum_{t} w_{t,J}^2}}$$
   Scaled to 0–100: $\text{TextSimilarity} = 100 \times \text{sim}(S, J)$ (returns $0$ if either vector norm is $0$).
5. **Final Match Score (0–100)**:
   $$\text{FinalMatch} = 0.70 \times \text{TextSimilarity} + 0.15 \times \text{EducationScore} + 0.10 \times \text{ExperienceScore} + 0.05 \times \text{PreferenceScore}$$

### 4. Step-by-Step Execution & Pseudocode
```text
FUNCTION recommendJobs(student, allJobs):
  eligible = FILTER allJobs WHERE status == 'published' AND deadline >= TODAY AND id NOT IN appliedJobs
  studentTokens = preprocess(buildStudentDocument(student))
  jobTokensList = [preprocess(buildJobDocument(job)) FOR job IN eligible]
  idfMap = computeSmoothIDF([studentTokens] + jobTokensList)
  studentVec = buildTfIdfVector(studentTokens, idfMap)

  results = []
  FOR idx, job IN enumerate(eligible):
    jobVec = buildTfIdfVector(jobTokensList[idx], idfMap)
    textSim = cosineSimilarity(studentVec, jobVec) * 100
    eduScore = computeEducationCompatibility(student.education, job.required_education)
    expScore = computeExperienceCompatibility(student.experiences, job.required_experience_years)
    prefScore = computePreferenceCompatibility(student.profile, job)
    finalScore = 0.70*textSim + 0.15*eduScore + 0.10*expScore + 0.05*prefScore
    matched, missing = diffSkills(student.skills, job.skills)
    results.append({ job, finalScore, matched, missing, explanation })

  SORT results BY finalScore DESC, textSim DESC
  RETURN results
```

### 5. Sample Calculation
Suppose Student $S$ has `TextSimilarity = 68.0`, `EducationScore = 100` (Bachelor matches Bachelor), `ExperienceScore = 100` (0 yrs required), and `PreferenceScore = 100` (Internship + Hybrid + Kathmandu match):
$$\text{FinalMatch} = (0.70 \times 68.0) + (0.15 \times 100) + (0.10 \times 100) + (0.05 \times 100) = 47.6 + 15 + 10 + 5 = 77.60\% \text{ (Top Match)}$$

### 6. Complexity Analysis
Let $M$ be the number of eligible jobs, $L$ be the average number of tokens per document, and $V$ be vocabulary size:
- **Time Complexity**: $O(M \cdot L)$ for preprocessing, TF-IDF construction, and sparse dot products.
- **Space Complexity**: $O(M \cdot L + V)$ for sparse vector maps and IDF table.

---

## Algorithm 2: Weighted Multi-Criteria Applicant Ranking Algorithm

### 1. Objective
Assist recruiters by objectively scoring and ranking all non-withdrawn applicants for a specific job vacancy across five transparent dimensions, without using sensitive demographic attributes or auto-rejecting candidates.

### 2. Evaluation Criteria & Formula
$$\text{FinalScore} = 0.40 \times S_{\text{skills}} + 0.20 \times S_{\text{education}} + 0.15 \times S_{\text{experience}} + 0.15 \times S_{\text{projects}} + 0.10 \times S_{\text{certifications}}$$
Each criterion is normalized to $[0, 100]$:
- **Skills Score (40%)**: Required skills carry 75% sub-weight and preferred skills 25%. Matched skills earn $0.78$–$1.00$ credit based on proficiency (`beginner`, `intermediate`, `advanced`, `expert`).
- **Education Score (20%)**: Up to 70 points for degree level meeting/exceeding `required_education` plus up to 30 points scaled by GPA ratio ($\text{GPA} / \text{MaxGPA}$).
- **Experience Score (15%)**: Up to 70 points for years of relevant experience vs. `required_experience_years` plus up to 30 points for keyword relevance in job titles/descriptions.
- **Projects & Portfolio Score (15%)**: Up to 35 points for project count, 15 points for GitHub/portfolio links, and up to 50 points for technology keyword overlap with the job.
- **Certifications Score (10%)**: Up to 45 points for certification count plus up to 55 points for domain/skill keyword relevance.

### 3. Deterministic Tie-Breaker
When two candidates have identical `final_score` (rounded to 2 decimals), ties are broken in strict order:
1. Higher `skills_score`
2. Higher `experience_score`
3. Higher `project_score`
4. Earlier `applied_at` timestamp
5. Lower `application_id`

### 4. Pseudocode
```text
FUNCTION rankApplicants(job, applicants):
  scored = []
  FOR applicant IN applicants:
    sSkills = calculateSkillsScore(applicant.skills, job.skills)
    sEdu    = calculateEducationScore(applicant.education, job.required_education)
    sExp    = calculateExperienceScore(applicant.experiences, job)
    sProj   = calculateProjectScore(applicant.projects, applicant.profile, job)
    sCert   = calculateCertificationScore(applicant.certifications, job)
    final   = 0.40*sSkills + 0.20*sEdu + 0.15*sExp + 0.15*sProj + 0.10*sCert
    scored.append({ applicant, final, sSkills, sEdu, sExp, sProj, sCert })

  SORT scored BY final DESC, sSkills DESC, sExp DESC, sProj DESC, appliedAt ASC, id ASC
  ASSIGN rankPosition = 1..N
  RETURN scored
```

### 5. Sample Calculation
Candidate A achieves: `Skills = 92.5`, `Education = 98.5` (Bachelor + 3.8 GPA), `Experience = 85.0`, `Projects = 90.0`, `Certifications = 80.0`:
$$\text{FinalScore} = (0.40 \times 92.5) + (0.20 \times 98.5) + (0.15 \times 85.0) + (0.15 \times 90.0) + (0.10 \times 80.0) = 37.0 + 19.7 + 12.75 + 13.5 + 8.0 = 90.95\%$$

### 6. Complexity Analysis
Let $A$ be the number of applicants for a job and $K$ be average profile items per applicant:
- **Time Complexity**: $O(A \cdot K + A \log A)$ for criterion evaluation and deterministic sorting.
- **Space Complexity**: $O(A)$ to store scored applicant records.
