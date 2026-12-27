import { useMemo, useState } from 'react';
import { Check, Trash2, XCircle } from 'lucide-react';
import {
  deletePostAsAdmin,
  removeReportedPostAndResolve,
  updateReportStatusAsAdmin,
} from '../../services/adminService';
import type { AdminRecord, ContentReport, Post } from '../../types';
import { formatPostTypeLabel, formatRelativeTime } from '../../utils/validation';
import { ConfirmActionModal } from './ConfirmActionModal';

interface AdminPostsPanelProps {
  admin: AdminRecord;
  posts: Post[];
  reports: ContentReport[];
}

export function AdminPostsPanel({ admin, posts, reports }: AdminPostsPanelProps) {
  const [tab, setTab] = useState<'pending_reports' | 'all_reports' | 'all_posts'>('pending_reports');
  const [confirmRemovePost, setConfirmRemovePost] = useState<{
    postId: string;
    title: string;
    report?: ContentReport;
  } | null>(null);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);

  const postsById = useMemo(() => {
    const map = new Map<string, Post>();
    for (const p of posts) map.set(p.id, p);
    return map;
  }, [posts]);

  const pendingReports = useMemo(
    () => reports.filter((r) => r.status === 'pending'),
    [reports]
  );

  const displayedReports = tab === 'pending_reports' ? pendingReports : reports;

  async function handleStatusChange(
    report: ContentReport,
    nextStatus: 'reviewed' | 'resolved' | 'dismissed'
  ) {
    if (busyReportId) return;
    setBusyReportId(report.id);
    try {
      await updateReportStatusAsAdmin(admin, report, nextStatus, '');
    } finally {
      setBusyReportId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Posts &amp; reports
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Review reported content, track resolution statuses, and remove policy-violating posts. Every action is recorded in the audit log.
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Moderation view"
        className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800/80"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pending_reports'}
          onClick={() => setTab('pending_reports')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'pending_reports'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
          }`}
        >
          Pending reports ({pendingReports.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'all_reports'}
          onClick={() => setTab('all_reports')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'all_reports'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
          }`}
        >
          All reports ({reports.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'all_posts'}
          onClick={() => setTab('all_posts')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'all_posts'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
          }`}
        >
          All posts ({posts.length})
        </button>
      </div>

      {tab !== 'all_posts' ? (
        displayedReports.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            {tab === 'pending_reports'
              ? 'No pending reports. The moderation queue is clear.'
              : 'No reports have been submitted yet.'}
          </div>
        ) : (
          <div className="space-y-3">
            {displayedReports.map((report) => {
              const livePost =
                report.targetType === 'post' ? postsById.get(report.targetId) : undefined;
              return (
                <article
                  key={report.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        <span className="capitalize font-semibold text-red-600 dark:text-red-400">
                          {report.reason}
                        </span>{' '}
                        · {report.targetType} · Reported by @{report.reporterUsername} ·{' '}
                        {formatRelativeTime(report.createdAt)}
                      </p>
                      <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-slate-100">
                        {report.targetTitle}
                      </h3>
                    </div>

                    <span className="text-xs font-semibold capitalize text-slate-600 dark:text-slate-300">
                      {report.status}
                    </span>
                  </div>

                  {report.details && (
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                      {report.details}
                    </p>
                  )}

                  {livePost && (
                    <div className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:bg-slate-950/70 dark:text-slate-300">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                        Live post excerpt by {livePost.authorName}:
                      </p>
                      <p className="mt-1 line-clamp-3 leading-relaxed">{livePost.content}</p>
                    </div>
                  )}

                  {report.resolutionNote && (
                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                      Note: {report.resolutionNote}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {report.status === 'pending' && (
                      <button
                        type="button"
                        disabled={busyReportId === report.id}
                        onClick={() => handleStatusChange(report, 'reviewed')}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Mark reviewed
                      </button>
                    )}

                    {(report.status === 'pending' || report.status === 'reviewed') && (
                      <>
                        <button
                          type="button"
                          disabled={busyReportId === report.id}
                          onClick={() => handleStatusChange(report, 'resolved')}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Resolve
                        </button>
                        <button
                          type="button"
                          disabled={busyReportId === report.id}
                          onClick={() => handleStatusChange(report, 'dismissed')}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Dismiss
                        </button>
                      </>
                    )}

                    {report.targetType === 'post' && livePost && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmRemovePost({
                            postId: report.targetId,
                            title: report.targetTitle,
                            report,
                          })
                        }
                        className="ml-auto inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove post
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          No posts published yet.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Post title</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3 text-right">Engagement</th>
                  <th className="px-4 py-3">Posted</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="max-w-xs truncate px-5 py-3.5 font-semibold text-slate-900 dark:text-slate-100">
                      {post.title}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {post.authorName} (@{post.authorUsername})
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-blue-600 dark:text-blue-400">
                      {formatPostTypeLabel(post.postType)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {post.likesCount} / {post.commentsCount}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {formatRelativeTime(post.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmRemovePost({ postId: post.id, title: post.title })
                        }
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 px-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmActionModal
        open={Boolean(confirmRemovePost)}
        title="Remove post permanently?"
        description={`"${confirmRemovePost?.title ?? ''}" will be deleted from SkillMate immediately and logged in the moderation history.`}
        confirmLabel="Remove post"
        destructive
        reasonLabel="Removal reason"
        reasonPlaceholder="e.g., Violates community guidelines"
        onCancel={() => setConfirmRemovePost(null)}
        onConfirm={async (note) => {
          if (!confirmRemovePost) return;
          if (confirmRemovePost.report) {
            await removeReportedPostAndResolve(admin, confirmRemovePost.report, note);
          } else {
            await deletePostAsAdmin(admin, confirmRemovePost.postId, confirmRemovePost.title, note);
          }
        }}
      />
    </div>
  );
}
