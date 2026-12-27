import { useMemo, useState } from 'react';
import { Ban, CheckCircle2, Eye, Search, X } from 'lucide-react';
import { setStudentAccountStatus } from '../../services/adminService';
import type { AdminRecord, ContentReport, StudentProfile } from '../../types';
import { Avatar } from '../Avatar';
import { ConfirmActionModal } from './ConfirmActionModal';

interface AdminStudentsPanelProps {
  admin: AdminRecord;
  students: StudentProfile[];
  reports: ContentReport[];
}

export function AdminStudentsPanel({
  admin,
  students,
  reports,
}: AdminStudentsPanelProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'suspended' | 'reported'>('all');
  const [inspected, setInspected] = useState<StudentProfile | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{
    student: StudentProfile;
    nextStatus: 'active' | 'suspended';
  } | null>(null);

  const reportCountByStudent = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of reports) {
      if (r.targetType === 'student' || r.targetType === 'post') {
        const key = r.targetType === 'student' ? r.targetId : r.targetAuthorId;
        map.set(key, (map.get(key) ?? 0) + 1);
      }
    }
    return map;
  }, [reports]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const status = s.accountStatus ?? 'active';
      const hasReports = (reportCountByStudent.get(s.uid) ?? 0) > 0;
      if (filter === 'active' && status !== 'active') return false;
      if (filter === 'suspended' && status !== 'suspended') return false;
      if (filter === 'reported' && !hasReports) return false;
      if (q) {
        const hay = [s.fullName, s.username, s.collegeName, s.department, ...s.skills]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, search, filter, reportCountByStudent]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Student management
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Search registered students, review public profiles, and manage account status. Private phone and register numbers remain hidden.
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, @username, college, or skill..."
            aria-label="Search registered students"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter students"
          className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800/80"
        >
          {(['all', 'active', 'suspended', 'reported'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={filter === tab}
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No students match this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-4 py-3">College &amp; Department</th>
                  <th className="px-4 py-3 text-right">Posts</th>
                  <th className="px-4 py-3 text-right">Reports</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((student) => {
                  const status = student.accountStatus ?? 'active';
                  const rCount = reportCountByStudent.get(student.uid) ?? 0;
                  return (
                    <tr
                      key={student.uid}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={student.fullName} src={student.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                              {student.fullName}
                            </p>
                            <p className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                              @{student.username}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                          {student.collegeName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {student.department} · {student.yearOfStudy}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {student.postsCount}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                        <span
                          className={
                            rCount > 0
                              ? 'font-semibold text-red-600 dark:text-red-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {rCount}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`text-xs font-semibold capitalize ${
                            status === 'suspended'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-blue-600 dark:text-blue-400'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setInspected(student)}
                            aria-label={`Inspect ${student.fullName}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>

                          {status === 'suspended' ? (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmTarget({ student, nextStatus: 'active' })
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-600 px-2.5 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Reactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmTarget({ student, nextStatus: 'suspended' })
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 px-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Public Profile Drawer Modal */}
      {inspected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-student-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar name={inspected.fullName} src={inspected.avatarUrl} size="lg" />
                <div>
                  <h2
                    id="inspect-student-title"
                    className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
                  >
                    {inspected.fullName}
                  </h2>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    @{inspected.username} · {(inspected.accountStatus ?? 'active')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspected(null)}
                aria-label="Close profile preview"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2 dark:border-slate-800">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">College</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">{inspected.collegeName}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Department &amp; year</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {inspected.department} · {inspected.yearOfStudy}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Headline</dt>
                <dd className="text-slate-800 dark:text-slate-200">{inspected.headline || '—'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Bio</dt>
                <dd className="text-slate-700 dark:text-slate-300">{inspected.bio || 'No bio provided.'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Skills</dt>
                <dd className="text-slate-800 dark:text-slate-200">
                  {inspected.skills.length > 0 ? inspected.skills.join(' · ') : 'None listed'}
                </dd>
              </div>
            </dl>

            {inspected.accountStatus === 'suspended' && inspected.suspendedReason && (
              <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
                Suspension reason: {inspected.suspendedReason}
              </p>
            )}

            <p className="mt-4 text-[11px] text-slate-500 dark:text-slate-400">
              Private fields (email, phone number, register number) are isolated under owner-only security rules and are not shown here.
            </p>
          </div>
        </div>
      )}

      {/* Confirm Suspend / Reactivate */}
      <ConfirmActionModal
        open={Boolean(confirmTarget)}
        title={
          confirmTarget?.nextStatus === 'suspended'
            ? `Suspend ${confirmTarget.student.fullName}?`
            : `Reactivate ${confirmTarget?.student.fullName}?`
        }
        description={
          confirmTarget?.nextStatus === 'suspended'
            ? 'Suspended students will be blocked from creating posts, comments, teammate calls, and opportunities until reactivated.'
            : 'This student will regain full access to post and collaborate on SkillMate.'
        }
        confirmLabel={
          confirmTarget?.nextStatus === 'suspended' ? 'Suspend account' : 'Reactivate account'
        }
        destructive={confirmTarget?.nextStatus === 'suspended'}
        requireReason={confirmTarget?.nextStatus === 'suspended'}
        reasonLabel={
          confirmTarget?.nextStatus === 'suspended'
            ? 'Suspension reason (shown to student)'
            : 'Moderation note (optional)'
        }
        reasonPlaceholder={
          confirmTarget?.nextStatus === 'suspended'
            ? 'e.g., Repeated spam or policy violation'
            : 'e.g., Issue reviewed and cleared'
        }
        onCancel={() => setConfirmTarget(null)}
        onConfirm={async (note) => {
          if (!confirmTarget) return;
          await setStudentAccountStatus(
            admin,
            confirmTarget.student,
            confirmTarget.nextStatus,
            note
          );
        }}
      />
    </div>
  );
}
