import { RefreshCw } from 'lucide-react';
import type { AdminMetrics } from '../../services/adminService';
import type { ContentReport, ModerationLog, Post, StudentProfile } from '../../types';
import {
  formatModerationActionLabel,
  formatPostTypeLabel,
  formatRelativeTime,
  toMillis,
} from '../../utils/validation';
import type { AdminSection } from '../../utils/router';

interface AdminOverviewProps {
  metrics: AdminMetrics | null;
  metricsLoading: boolean;
  onRefreshMetrics: () => void;
  students: StudentProfile[];
  posts: Post[];
  reports: ContentReport[];
  logs: ModerationLog[];
  onNavigateSection: (section: AdminSection) => void;
}

export function AdminOverview({
  metrics,
  metricsLoading,
  onRefreshMetrics,
  students,
  posts,
  reports,
  logs,
  onNavigateSection,
}: AdminOverviewProps) {
  const kpis = [
    {
      label: 'Total registered students',
      value: metrics?.totalStudents ?? students.length,
      section: 'students' as AdminSection,
      accent: 'text-slate-900 dark:text-slate-100',
    },
    {
      label: 'Total posts',
      value: metrics?.totalPosts ?? posts.length,
      section: 'posts' as AdminSection,
      accent: 'text-slate-900 dark:text-slate-100',
    },
    {
      label: 'Total projects',
      value:
        metrics?.totalProjects ?? posts.filter((p) => p.postType === 'project').length,
      section: 'posts' as AdminSection,
      accent: 'text-blue-600 dark:text-blue-400',
    },
    {
      label: 'Pending reports',
      value:
        metrics?.pendingReports ??
        reports.filter((r) => r.status === 'pending').length,
      section: 'posts' as AdminSection,
      accent:
        (metrics?.pendingReports ?? 0) > 0
          ? 'text-red-600 dark:text-red-400'
          : 'text-slate-900 dark:text-slate-100',
    },
  ];

  // Combine real recent student, post, report, and moderation activity
  const activityItems = [
    ...students.slice(0, 4).map((s) => ({
      id: `student_${s.uid}`,
      title: `${s.fullName} registered`,
      detail: `${s.collegeName} · ${s.department}`,
      ts: s.createdAt,
      kind: 'Student',
    })),
    ...posts.slice(0, 4).map((p) => ({
      id: `post_${p.id}`,
      title: `${p.authorName} published ${formatPostTypeLabel(p.postType).toLowerCase()}`,
      detail: p.title,
      ts: p.createdAt,
      kind: 'Post',
    })),
    ...reports.slice(0, 4).map((r) => ({
      id: `report_${r.id}`,
      title: `Report submitted (${r.reason})`,
      detail: r.targetTitle,
      ts: r.createdAt,
      kind: 'Report',
    })),
    ...logs.slice(0, 4).map((l) => ({
      id: `log_${l.id}`,
      title: formatModerationActionLabel(l.action),
      detail: l.targetLabel,
      ts: l.createdAt,
      kind: 'Moderation',
    })),
  ]
    .sort((a, b) => toMillis(b.ts) - toMillis(a.ts))
    .slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Dashboard overview
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live counts and recent activity from Cloud Firestore.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshMetrics}
          disabled={metricsLoading}
          className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${metricsLoading ? 'animate-spin' : ''}`} />
          Refresh counts
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onNavigateSection(item.section)}
            className="rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {item.label}
            </p>
            <p
              className={`mt-2 font-display text-3xl font-bold tracking-tight tabular-nums ${item.accent}`}
            >
              {metricsLoading && !metrics ? '—' : item.value}
            </p>
          </button>
        ))}
      </div>

      {/* Recent Activity */}
      <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Recent activity
          </h2>
          <button
            type="button"
            onClick={() => onNavigateSection('activity')}
            className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            View moderation log
          </button>
        </div>

        {activityItems.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No recorded activity yet.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {activityItems.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {item.kind} · {item.detail}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {formatRelativeTime(item.ts)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
