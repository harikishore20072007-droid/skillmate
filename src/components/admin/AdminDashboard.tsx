import { useEffect, useState } from 'react';
import {
  Briefcase,
  ClipboardList,
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import {
  fetchAdminMetrics,
  subscribeAllReports,
  subscribeModerationLogs,
  type AdminMetrics,
} from '../../services/adminService';
import {
  subscribeOpportunities,
  subscribePosts,
  subscribePublicStudents,
} from '../../services/skillmateService';
import type {
  AdminRecord,
  ContentReport,
  ModerationLog,
  Opportunity,
  Post,
  StudentProfile,
} from '../../types';
import type { AdminSection } from '../../utils/router';
import {
  formatModerationActionLabel,
  formatRelativeTime,
} from '../../utils/validation';
import { BrandMark } from '../BrandMark';
import { AdminOpportunitiesPanel } from './AdminOpportunitiesPanel';
import { AdminOverview } from './AdminOverview';
import { AdminPostsPanel } from './AdminPostsPanel';
import { AdminStudentsPanel } from './AdminStudentsPanel';

interface AdminDashboardProps {
  admin: AdminRecord;
  section: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  onReturnToApp: () => void;
  onSignOut: () => Promise<void>;
}

const ADMIN_NAV: Array<{ id: AdminSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'posts', label: 'Posts & Reports', icon: Flag },
  { id: 'opportunities', label: 'Opportunities', icon: Briefcase },
  { id: 'activity', label: 'Moderation Log', icon: ClipboardList },
];

export function AdminDashboard({
  admin,
  section,
  onSelectSection,
  onReturnToApp,
  onSignOut,
}: AdminDashboardProps) {
  const { theme, toggleTheme } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [logs, setLogs] = useState<ModerationLog[]>([]);

  const loadMetrics = () => {
    setMetricsLoading(true);
    fetchAdminMetrics()
      .then(setMetrics)
      .catch((err) => console.error('Failed to fetch admin metrics:', err))
      .finally(() => setMetricsLoading(false));
  };

  useEffect(() => {
    loadMetrics();
    const unsubStudents = subscribePublicStudents(setStudents);
    const unsubPosts = subscribePosts(setPosts);
    const unsubOpps = subscribeOpportunities(setOpportunities);
    const unsubReports = subscribeAllReports(setReports);
    const unsubLogs = subscribeModerationLogs(setLogs);

    return () => {
      unsubStudents();
      unsubPosts();
      unsubOpps();
      unsubReports();
      unsubLogs();
    };
  }, [admin.uid]);

  function handleNav(next: AdminSection) {
    onSelectSection(next);
    setDrawerOpen(false);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <div className="space-y-0.5">
            <BrandMark />
            <p className="pl-9 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Admin Console
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="space-y-1">
          {ADMIN_NAV.map(({ id, label, icon: Icon }) => {
            const active = section === id;
            const pendingCount =
              id === 'posts'
                ? reports.filter((r) => r.status === 'pending').length
                : 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </span>
                {pendingCount > 0 && (
                  <span className="font-mono text-xs tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <div className="px-2">
          <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
            {admin.displayName || 'Administrator'}
          </p>
          <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {admin.email}
          </p>
        </div>

        <button
          type="button"
          onClick={onReturnToApp}
          className="flex w-full items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Open student app
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
          <button
            type="button"
            onClick={() => onSignOut()}
            aria-label="Sign out of admin console"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-950/95">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open admin navigation"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-200"
          >
            <Menu className="h-4 w-4" />
          </button>
          <BrandMark />
        </div>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Admin
        </span>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-64 border-r border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="mx-auto flex max-w-[1440px]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-[250px] shrink-0 border-r border-slate-200 bg-white p-5 lg:sticky lg:top-0 lg:block lg:h-screen dark:border-slate-800 dark:bg-slate-900">
          {sidebarContent}
        </aside>

        {/* Main Admin Content */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-8">
          {section === 'overview' && (
            <AdminOverview
              metrics={metrics}
              metricsLoading={metricsLoading}
              onRefreshMetrics={loadMetrics}
              students={students}
              posts={posts}
              reports={reports}
              logs={logs}
              onNavigateSection={handleNav}
            />
          )}

          {section === 'students' && (
            <AdminStudentsPanel
              admin={admin}
              students={students}
              reports={reports}
            />
          )}

          {section === 'posts' && (
            <AdminPostsPanel
              admin={admin}
              posts={posts}
              reports={reports}
            />
          )}

          {section === 'opportunities' && (
            <AdminOpportunitiesPanel
              admin={admin}
              opportunities={opportunities}
            />
          )}

          {section === 'activity' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Moderation history
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Tamper-proof audit trail of administrator actions across SkillMate.
                </p>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                {logs.length === 0 ? (
                  <div className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    No moderation actions recorded yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                        <tr>
                          <th className="px-5 py-3">Action</th>
                          <th className="px-4 py-3">Target</th>
                          <th className="px-4 py-3">Admin</th>
                          <th className="px-4 py-3">Note</th>
                          <th className="px-5 py-3 text-right">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {logs.map((entry) => (
                          <tr key={entry.id}>
                            <td className="px-5 py-3.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {formatModerationActionLabel(entry.action)}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                              {entry.targetLabel}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                              {entry.adminEmail}
                            </td>
                            <td className="max-w-xs truncate px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                              {entry.note || '—'}
                            </td>
                            <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-500 dark:text-slate-400">
                              {formatRelativeTime(entry.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
