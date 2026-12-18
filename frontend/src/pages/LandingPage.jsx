import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Briefcase,
  Sparkles,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Building2,
  GraduationCap,
  Users,
  Clock,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import api from '../services/api';
import { formatLabel, formatSalary } from '../utils/formatters';

export function LandingPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [landingData, setLandingData] = useState({
    stats: { totalStudents: 0, totalCompanies: 0, activeJobs: 0, totalApplications: 0 },
    featuredJobs: [],
    categories: [],
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/jobs/landing')
      .then((res) => setLandingData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (locationQuery.trim()) params.set('location', locationQuery.trim());
    navigate(`/jobs?${params.toString()}`);
  };

  const testimonials = [
    {
      name: 'Aarav Shrestha (Demo Profile)',
      role: 'BCA Final Year Student',
      quote:
        'Seeing my exact skill match percentage and missing skills helped me tailor my portfolio before applying for internships.',
    },
    {
      name: 'Priya Adhikari (Demo Profile)',
      role: 'Talent Lead, Himalayan Cloud Labs',
      quote:
        'The weighted applicant ranking cut our screening time in half while keeping full transparency on every candidate score.',
    },
    {
      name: 'Rohan Maharjan (Demo Profile)',
      role: 'Junior React Developer',
      quote:
        'I completed the 7-step profile wizard in five minutes and immediately discovered entry-level roles tailored to my projects.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.22),transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-semibold text-blue-200">
              <Sparkles className="h-3.5 w-3.5" />
              Powered by TF-IDF Cosine Matching & Weighted Applicant Ranking
            </div>
            <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-tight">
              Launch Your Career With{' '}
              <span className="text-blue-400">Intelligent Job Matching</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Connecting college students and fresh graduates with verified internships, part-time roles, and entry-level opportunities—backed by explainable compatibility scores.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col sm:flex-row gap-2.5 rounded-2xl bg-white p-2.5 shadow-elevated"
            >
              <div className="flex flex-1 items-center gap-2.5 px-3">
                <Search className="h-5 w-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Job title, skill (e.g. React, Python, SQL), or company"
                  className="w-full py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
              <div className="hidden sm:block w-px bg-slate-200 my-1.5" />
              <div className="flex sm:w-52 items-center gap-2 px-3">
                <MapPin className="h-5 w-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  placeholder="Location or Remote"
                  className="w-full py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-accent px-6 py-3 rounded-xl">
                Search Jobs
              </button>
            </form>

            {/* Live Stats */}
            <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-white/10">
              <div>
                <p className="text-2xl sm:text-3xl font-bold text-white">{landingData.stats.activeJobs}+</p>
                <p className="text-xs text-slate-300 mt-0.5">Active Openings</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold text-white">{landingData.stats.totalCompanies}+</p>
                <p className="text-xs text-slate-300 mt-0.5">Verified Companies</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold text-white">{landingData.stats.totalStudents}+</p>
                <p className="text-xs text-slate-300 mt-0.5">Registered Students</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold text-white">{landingData.stats.totalApplications}+</p>
                <p className="text-xs text-slate-300 mt-0.5">Applications Processed</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Jobs */}
      <section className="mx-auto max-w-7xl w-full px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900">Featured Student Opportunities</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Hand-picked internships and entry-level roles from verified employers.
            </p>
          </div>
          <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700">
            Explore all jobs <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card p-6 h-52 animate-pulse bg-white" />
            ))}
          </div>
        ) : landingData.featuredJobs.length === 0 ? (
          <div className="card p-10 text-center text-slate-500">
            No active job listings yet. Register as a recruiter to publish opportunities.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {landingData.featuredJobs.map((job) => (
              <Link
                key={job.id}
                to={`/jobs/${job.id}`}
                className="card p-6 flex flex-col justify-between transition hover:-translate-y-0.5 hover:shadow-elevated group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                        {formatLabel(job.job_type)}
                      </span>
                      <h3 className="mt-2.5 text-lg font-bold text-navy-900 group-hover:text-blue-600 transition">
                        {job.title}
                      </h3>
                      <p className="mt-1 text-sm font-medium text-slate-600 flex items-center gap-1.5">
                        <Building2 className="h-4 w-4 text-slate-400" />
                        {job.company_name}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-md">
                      <MapPin className="h-3.5 w-3.5" /> {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-md">
                      <Clock className="h-3.5 w-3.5" /> {formatLabel(job.work_mode)}
                    </span>
                  </div>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}
                  </span>
                  <span className="font-semibold text-blue-600 group-hover:translate-x-0.5 transition">
                    View Details →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-white border-y border-slate-200/80 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900">How SmartPortal Works</h2>
            <p className="mt-2 text-sm text-slate-600">
              Transparent algorithmic matching built specifically for academic and early-career hiring.
            </p>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70">
              <div className="h-11 w-11 rounded-xl bg-navy-800 text-white flex items-center justify-center font-bold">
                1
              </div>
              <h3 className="mt-4 text-lg font-bold text-navy-900">Guided 7-Step Student Profile</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Students build a verified academic profile covering education, technical skills, projects, certifications, internships, and PDF resumes.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70">
              <div className="h-11 w-11 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-navy-900">TF-IDF & Cosine Job Matching</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Our content-based recommendation engine computes TF-IDF cosine similarity (70%) alongside education (15%), experience (10%), and preferences (5%).
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70">
              <div className="h-11 w-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-navy-900">Weighted Applicant Ranking</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Recruiters review applicants ranked objectively by skills (40%), education (20%), experience (15%), projects (15%), and certifications (10%).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="mx-auto max-w-7xl w-full px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 mb-2">Explore by Category</h2>
        <p className="text-sm text-slate-600 mb-8">Discover student-friendly opportunities across high-demand fields.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {landingData.categories.slice(0, 8).map((cat) => (
            <Link
              key={cat.id}
              to={`/jobs?category_id=${cat.id}`}
              className="card p-5 flex items-center justify-between hover:border-blue-300 hover:shadow-md transition"
            >
              <div>
                <h3 className="text-sm font-bold text-navy-900">{cat.name}</h3>
                <p className="mt-1 text-xs text-slate-500">{cat.active_jobs_count} open positions</p>
              </div>
              <div className="h-9 w-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Briefcase className="h-4 w-4" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Student & Recruiter Benefits */}
      <section id="for-recruiters" className="bg-navy-900 text-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-10 lg:grid-cols-2">
          <div className="rounded-2xl bg-navy-800/80 border border-navy-700 p-8">
            <div className="inline-flex items-center gap-2 text-blue-300 text-xs font-semibold uppercase tracking-wider">
              <GraduationCap className="h-4 w-4" /> For Students & Graduates
            </div>
            <h3 className="mt-3 text-2xl font-bold">Understand Your Compatibility Before Applying</h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-200">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-blue-400 shrink-0" />
                <span>Personalized job match percentages from 0–100% with clear explanations.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-blue-400 shrink-0" />
                <span>See matched skills vs. missing skills to focus your upskilling efforts.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-blue-400 shrink-0" />
                <span>Real-time application lifecycle tracking and interview notifications.</span>
              </li>
            </ul>
            <Link to="/register" className="mt-7 btn-accent">
              Create Student Account
            </Link>
          </div>

          <div className="rounded-2xl bg-white text-slate-900 p-8 shadow-elevated">
            <div className="inline-flex items-center gap-2 text-navy-700 text-xs font-semibold uppercase tracking-wider">
              <Users className="h-4 w-4" /> For Campus Recruiters
            </div>
            <h3 className="mt-3 text-2xl font-bold text-navy-900">Hire Faster With Explainable Ranking</h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                <span>Multi-criteria scoring across skills, academics, projects, and certifications.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                <span>Bias-free scoring—no personal demographic attributes ever enter the ranking formula.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                <span>Human-in-the-loop shortlisting, resume review, and interview scheduling.</span>
              </li>
            </ul>
            <Link to="/register?role=recruiter" className="mt-7 btn-primary">
              Register as Recruiter
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials (Demo Content) */}
      <section className="mx-auto max-w-7xl w-full px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">Demo Testimonials</span>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-navy-900">Built for Academic & Industry Success</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {testimonials.map((item) => (
            <div key={item.name} className="card p-6">
              <p className="text-sm text-slate-600 leading-relaxed">“{item.quote}”</p>
              <div className="mt-5 pt-4 border-t border-slate-100">
                <p className="text-sm font-bold text-navy-900">{item.name}</p>
                <p className="text-xs text-slate-500">{item.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
}
