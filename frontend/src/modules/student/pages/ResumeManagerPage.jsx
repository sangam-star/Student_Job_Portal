import React, { useEffect, useState } from 'react';
import { FileText, Upload, Trash2, Star, Download } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { EmptyState } from '../../../components/ui/Feedback';
import { formatDate } from '../../../utils/formatters';

export function ResumeManagerPage() {
  const [resumes, setResumes] = useState([]);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { showToast } = useToast();

  const load = async () => {
    const res = await api.get('/student/resumes');
    setResumes(res.data.data || []);
  };

  useEffect(() => {
    load().catch((err) => showToast(err.message, 'error'));
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      await api.post('/student/resume', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      showToast('Resume uploaded successfully!');
      setFile(null);
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSetPrimary = async (id) => {
    await api.put(`/student/resume/${id}/primary`);
    showToast('Primary resume updated.');
    await load();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/student/resume/${deleteTarget.id}`);
    showToast('Resume deleted.');
    setDeleteTarget(null);
    await load();
  };

  const handleDownload = async (resume) => {
    try {
      const res = await api.get(`/resumes/${resume.id}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      window.open(url, '_blank');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="card p-6">
        <h2 className="text-lg font-bold text-navy-900">Upload New Resume (PDF Only, Max 5 MB)</h2>
        <form onSubmit={handleUpload} className="mt-4 flex flex-col sm:flex-row gap-3">
          <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="input-field" />
          <button type="submit" disabled={uploading || !file} className="btn-primary shrink-0">
            <Upload className="h-4 w-4" /> {uploading ? 'Uploading...' : 'Upload PDF'}
          </button>
        </form>
      </div>

      {resumes.length === 0 ? (
        <EmptyState icon={FileText} title="No resumes uploaded" description="Upload a PDF resume to apply quickly to jobs." />
      ) : (
        <div className="card divide-y divide-slate-100">
          {resumes.map((r) => (
            <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-blue-600" />
                  <span className="font-bold text-sm text-navy-900">{r.original_filename}</span>
                  {r.is_primary ? (
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      Primary
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {Math.round(r.file_size_bytes / 1024)} KB • Uploaded {formatDate(r.uploaded_at)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleDownload(r)} className="btn-secondary py-1.5 px-3 text-xs">
                  <Download className="h-3.5 w-3.5" /> View PDF
                </button>
                {!r.is_primary && (
                  <button onClick={() => handleSetPrimary(r.id)} className="btn-secondary py-1.5 px-3 text-xs">
                    <Star className="h-3.5 w-3.5" /> Set Primary
                  </button>
                )}
                <button onClick={() => setDeleteTarget(r)} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Resume?"
        message={`Delete "${deleteTarget?.original_filename}" permanently?`}
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
