import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-navy-950 text-slate-300 border-t border-navy-900">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 text-white">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600">
                <Briefcase className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-bold">Smart Student Job Portal</span>
            </div>
            <p className="mt-3 max-w-md text-sm text-slate-400 leading-relaxed">
              An intelligent campus-to-career recruitment platform powered by TF-IDF Content-Based Job Recommendations and Weighted Multi-Criteria Applicant Ranking.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/jobs" className="hover:text-white transition">Browse Opportunities</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Student Registration</Link></li>
              <li><Link to="/register?role=recruiter" className="hover:text-white transition">Recruiter Sign Up</Link></li>
              <li><Link to="/login" className="hover:text-white transition">Account Sign In</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider">Algorithms</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>TF-IDF & Cosine Similarity</li>
              <li>Skill Gap Identification</li>
              <li>Weighted Applicant Scoring</li>
              <li>Explainable Match Analytics</li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-navy-900 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Smart Student Job Portal. BCA 6th Semester Academic Project.</p>
          <p className="mt-2 sm:mt-0">Built with React, Node.js, Express & MySQL</p>
        </div>
      </div>
    </footer>
  );
}
