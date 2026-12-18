import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, RefreshCw, Eye, ArrowLeft, ShieldCheck } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { EmptyState, SkeletonTable } from '../../../components/ui/Feedback';
import { formatLabel, getScoreColor, getStatusBadgeClass } from '../../../utils/formatters';

export function RankedApplicantsPage() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/recruiter/jobs/${id}/rankings`);
      setJob(res.data.data.job);
      setRankings(res.data.data.rankings || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleRecalculate = async () => {
    setRecalculating(true);
    try {
      const res = await api.post(`/recruiter/jobs/${id}/rankings/recalculate`);
      setRankings(res.data.data.rankings || []);
      showToast('Applicant rankings recalculated from live candidate profiles!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRecalculating(false);
    }
  };

  if (loading) return <SkeletonTable rows={5} />;

  const chartData = rankings.slice(0, 8).map((r) => ({
    name: r.full_name.split(' ')[0],
    finalScore: r.final_score,
    skills: r.skills_score,
    projects: r.project_score,
  }));

  return (
    <div className="space-y-6">
      <Link to="/recruiter/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900">
        <ArrowLeft className="h-4 w-4" /> Back to Jobs
      </Link>

      <div className="card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
            <Award className="h-4 w-4" /> Weighted Multi-Criteria Applicant Ranking
          </div>
          <h2 className="mt-1 text-xl font-bold text-navy-900">{job?.title}</h2>
          <p className="mt-1 text-xs text-slate-600">
            Formula: Skills (40%) + Education (20%) + Experience (15%) + Projects (15%) + Certifications (10%)
          </p>
        </div>
        <button onClick={handleRecalculate} disabled={recalculating} className="btn-primary shrink-0">
          <RefreshCw className={`h-4 w-4 ${recalculating ? 'animate-spin' : ''}`} />
          {recalculating ? 'Ranking...' : 'Execute / Recalculate Ranking'}
        </button>
      </div>

      <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs text-blue-900 flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" />
        <span>
          Decision-support notice: Algorithmic scores assist fair screening without sensitive personal attributes and never auto-reject candidates.
        </span>
      </div>

      {rankings.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No applicants to rank yet"
          description="Once students apply to this job, their multi-criteria ranking scores will appear here."
        />
      ) : (
        <>
          <div className="card p-6">
            <h3 className="text-sm font-bold text-navy-900 mb-3">Top Candidates Comparison</h3>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="finalScore" name="Final Score %" fill="#1d3a7d" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="skills" name="Skills %" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">Rank</th>
                    <th className="px-4 py-3.5">Applicant</th>
                    <th className="px-4 py-3.5">Final Score</th>
                    <th className="px-4 py-3.5">Skills (40%)</th>
                    <th className="px-4 py-3.5">Edu (20%)</th>
                    <th className="px-4 py-3.5">Exp (15%)</th>
                    <th className="px-4 py-3.5">Proj (15%)</th>
                    <th className="px-4 py-3.5">Cert (10%)</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rankings.map((r) => (
                    <tr key={r.application_id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-4 font-extrabold text-navy-900">#{r.rank_position}</td>
                      <td className="px-4 py-4">
                        <p className="font-bold text-navy-900">{r.full_name}</p>
                        <p className="text-xs text-slate-500">{r.headline || r.email}</p>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-extrabold ${getScoreColor(r.final_score)}`}>
                          {Math.round(r.final_score)}%
                        </span>
                      </td>
                      <td className="px-4 py-4 font-medium">{r.skills_score}%</td>
                      <td className="px-4 py-4 font-medium">{r.education_score}%</td>
                      <td className="px-4 py-4 font-medium">{r.experience_score}%</td>
                      <td className="px-4 py-4 font-medium">{r.project_score}%</td>
                      <td className="px-4 py-4 font-medium">{r.certification_score}%</td>
                      <td className="px-4 py-4">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(r.application_status)}`}>
                          {formatLabel(r.application_status)}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <Link to={`/recruiter/applications/${r.application_id}`} className="btn-primary py-1.5 px-3 text-xs">
                          <Eye className="h-3.5 w-3.5" /> View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
