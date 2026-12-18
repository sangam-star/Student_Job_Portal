export function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatSalary(min, max, currency = 'NPR') {
  if (!min && !max) return 'Competitive / Negotiable';
  const fmt = (n) => Number(n).toLocaleString();
  if (min && max) return `${currency} ${fmt(min)} – ${fmt(max)}`;
  if (min) return `From ${currency} ${fmt(min)}`;
  return `Up to ${currency} ${fmt(max)}`;
}

export function formatLabel(str) {
  if (!str) return '';
  return String(str)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getStatusBadgeClass(status) {
  const map = {
    submitted: 'bg-blue-50 text-blue-700 border-blue-200',
    under_review: 'bg-amber-50 text-amber-700 border-amber-200',
    shortlisted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    interview_scheduled: 'bg-purple-50 text-purple-700 border-purple-200',
    selected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    withdrawn: 'bg-slate-100 text-slate-600 border-slate-200',
    published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending_approval: 'bg-amber-50 text-amber-700 border-amber-200',
    draft: 'bg-slate-100 text-slate-700 border-slate-200',
    closed: 'bg-slate-200 text-slate-700 border-slate-300',
    expired: 'bg-rose-50 text-rose-700 border-rose-200',
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    suspended: 'bg-rose-50 text-rose-700 border-rose-200',
    verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
  };
  return map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
}

export function getScoreColor(score) {
  const n = Number(score || 0);
  if (n >= 75) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
  if (n >= 55) return 'text-blue-700 bg-blue-50 border-blue-200';
  if (n >= 35) return 'text-amber-700 bg-amber-50 border-amber-200';
  return 'text-slate-700 bg-slate-100 border-slate-200';
}
