import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { EmptyState } from '../../components/ui/Feedback';
import { formatDate } from '../../utils/formatters';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications?limit=50');
      setNotifications(res.data.data.notifications || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (n) => {
    if (!n.is_read) {
      await api.put(`/notifications/${n.id}/read`);
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
    }
    if (n.link) navigate(n.link);
  };

  const markAll = async () => {
    await api.put('/notifications/read-all');
    setNotifications((prev) => prev.map((x) => ({ ...x, is_read: true })));
    showToast('All notifications marked as read');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-navy-900">Notifications</h2>
          <p className="text-sm text-slate-600">Stay updated on job recommendations, applications, and approvals.</p>
        </div>
        {notifications.some((n) => !n.is_read) && (
          <button onClick={markAll} className="btn-secondary">
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        )}
      </div>

      {loading ? (
        <div className="card p-6 h-48 animate-pulse" />
      ) : notifications.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications yet" description="Activity updates will appear here." />
      ) : (
        <div className="card divide-y divide-slate-100">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => markRead(n)}
              className={`p-5 cursor-pointer hover:bg-slate-50 transition flex items-start justify-between gap-4 ${
                !n.is_read ? 'bg-blue-50/40' : ''
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-navy-900">{n.title}</span>
                  {!n.is_read && (
                    <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">NEW</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                <p className="mt-1.5 text-xs text-slate-400">{formatDate(n.created_at)}</p>
              </div>
              {n.link && <span className="text-xs font-semibold text-blue-600 shrink-0">View →</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
