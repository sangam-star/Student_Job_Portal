import React from 'react';

export function SkeletonCard({ count = 3 }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-6 animate-pulse">
          <div className="h-4 w-2/3 bg-slate-200 rounded mb-3" />
          <div className="h-3 w-1/2 bg-slate-100 rounded mb-5" />
          <div className="h-16 bg-slate-100 rounded mb-4" />
          <div className="flex gap-2">
            <div className="h-6 w-16 bg-slate-200 rounded-full" />
            <div className="h-6 w-20 bg-slate-200 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5 }) {
  return (
    <div className="card p-6 animate-pulse space-y-4">
      <div className="h-5 w-48 bg-slate-200 rounded" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 bg-slate-100 rounded" />
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card p-10 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div className="h-12 w-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1.5 text-sm text-slate-500 max-w-md">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
