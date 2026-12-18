import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { EmptyState, SkeletonTable } from '../../../components/ui/Feedback';
import { formatLabel } from '../../../utils/formatters';

export function RecruiterInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get('/recruiter/interviews')
      .then((res) => setInterviews(res.data.data || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <SkeletonTable rows={4} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-navy-900">Scheduled Interviews</h2>
        <p className="text-sm text-slate-600">All upcoming and past candidate interviews.</p>
      </div>

      {interviews.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No interviews scheduled yet"
          description="Schedule interviews directly from any ranked applicant's profile."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Candidate</th>
                  <th className="px-5 py-3.5">Job Role</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Date & Time</th>
                  <th className="px-5 py-3.5">Link / Location</th>
                  <th className="px-5 py-3.5 text-right">Applicant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {interviews.map((iv) => (
                  <tr key={iv.id}>
                    <td className="px-5 py-4 font-semibold text-navy-900">{iv.student_name}</td>
                    <td className="px-5 py-4 text-slate-700">{iv.job_title}</td>
                    <td className="px-5 py-4 text-xs">{formatLabel(iv.interview_type)}</td>
                    <td className="px-5 py-4 text-xs text-slate-700">{new Date(iv.scheduled_at).toLocaleString()}</td>
                    <td className="px-5 py-4 text-xs text-blue-700">{iv.meeting_link_or_location}</td>
                    <td className="px-5 py-4 text-right">
                      <Link to={`/recruiter/applications/${iv.application_id}`} className="btn-secondary py-1 px-3 text-xs">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
