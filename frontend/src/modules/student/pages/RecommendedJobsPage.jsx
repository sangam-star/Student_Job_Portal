import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, RefreshCw, CheckCircle2, XCircle, MapPin, Building2 } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { SkeletonCard, EmptyState } from '../../../components/ui/Feedback';
import { formatLabel, formatSalary, getScoreColor } from '../../../utils/formatters';

export function RecommendedJobsPage() {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const { showToast } = useToast();

  const loadRecommendations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/recommendations');
      setRecommendations(res.data.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecommendations();
  }, []);

  const handleRecalculate = async () => {
    setRecalculating(true);
    try {
      const res = await api.post('/recommendations/recalculate');
      setRecommendations(res.data.data || []);
      showToast('Recommendations recalculated with latest TF-IDF vectors!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRecalculating(false);
    }
  };

  const filtered =
    categoryFilter === 'ALL'
      ? recommendations
      : recommendations.filter((r) => r.recommendationCategory === categoryFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy-900 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-600" />
            Content-Based Job Recommendations
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Formula: (0.70 × TF-IDF Text Similarity) + (0.15 × Education) + (0.10 × Experience) + (0.05 × Preferences)
          </p>
        </div>
        <button onClick={handleRecalculate} disabled={recalculating} className="btn-secondary">
          <RefreshCw className={`h-4 w-4 ${recalculating ? 'animate-spin' : ''}`} />
          {recalculating ? 'Recalculating...' : 'Recalculate Matches'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {['ALL', 'Top Match', 'Strong Match', 'Good Match', 'Explore'].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              categoryFilter === cat
                ? 'bg-navy-800 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat === 'ALL' ? 'All Matches' : cat}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonCard count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No recommendations in this category"
          description="Try selecting another match category or updating your skills in your profile."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((rec) => (
            <div key={rec.jobId} className="card p-6">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link to={`/jobs/${rec.jobId}`} className="text-lg font-bold text-navy-900 hover:text-blue-600">
                      {rec.job.title}
                    </Link>
                    <span className={`rounded-full border px-3 py-0.5 text-xs font-extrabold ${getScoreColor(rec.finalScore)}`}>
                      {Math.round(rec.finalScore)}% Match
                    </span>
                    <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {rec.recommendationCategory}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 flex items-center gap-3 flex-wrap">
                    <span className="inline-flex items-center gap-1"><Building2 className="h-4 w-4 text-slate-400" /> {rec.job.company_name}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4 text-slate-400" /> {rec.job.location} ({formatLabel(rec.job.work_mode)})</span>
                    <span className="font-semibold text-slate-800">{formatSalary(rec.job.salary_min, rec.job.salary_max, rec.job.salary_currency)}</span>
                  </p>
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-100">
                    <strong>Why recommended:</strong> {rec.explanation}
                  </p>

                  <div className="flex flex-wrap gap-4 pt-1 text-xs">
                    {rec.matchedSkills?.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Matched:
                        </span>
                        {rec.matchedSkills.map((s) => (
                          <span key={s} className="rounded bg-emerald-50 text-emerald-700 px-2 py-0.5 font-medium">{s}</span>
                        ))}
                      </div>
                    )}
                    {rec.missingSkills?.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-rose-700 flex items-center gap-1">
                          <XCircle className="h-3.5 w-3.5" /> Missing:
                        </span>
                        {rec.missingSkills.map((s) => (
                          <span key={s} className="rounded bg-rose-50 text-rose-700 px-2 py-0.5 font-medium">{s}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:w-64 shrink-0 rounded-xl bg-slate-50 p-4 border border-slate-200/70 space-y-2 text-xs">
                  <p className="font-bold text-navy-900 uppercase tracking-wider text-[11px]">Score Breakdown</p>
                  <div className="flex justify-between"><span>TF-IDF Similarity (70%)</span><strong>{rec.textSimilarityScore}%</strong></div>
                  <div className="flex justify-between"><span>Education (15%)</span><strong>{rec.educationScore}%</strong></div>
                  <div className="flex justify-between"><span>Experience (10%)</span><strong>{rec.experienceScore}%</strong></div>
                  <div className="flex justify-between"><span>Preferences (5%)</span><strong>{rec.preferenceScore}%</strong></div>
                  <Link to={`/jobs/${rec.jobId}`} className="btn-primary w-full mt-2 py-2 text-xs">
                    View Job & Apply
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
