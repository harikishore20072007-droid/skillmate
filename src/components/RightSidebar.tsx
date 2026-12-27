import { useState } from 'react';
import { ArrowRight, Loader2, UserPlus } from 'lucide-react';
import { toggleFollowStudent } from '../services/skillmateService';
import type { NavSection, Opportunity, StudentProfile } from '../types';
import { rankSuggestedPeers } from '../utils/filters';
import { formatOpportunityTypeLabel } from '../utils/validation';
import { Avatar } from './Avatar';

interface RightSidebarProps {
  currentUser: StudentProfile;
  students: StudentProfile[];
  opportunities: Opportunity[];
  followingIds: Set<string>;
  onNavigate: (section: NavSection) => void;
  onSelectStudent: (uid: string) => void;
}

export function RightSidebar({
  currentUser,
  students,
  opportunities,
  followingIds,
  onNavigate,
  onSelectStudent,
}: RightSidebarProps) {
  const [followBusy, setFollowBusy] = useState<string | null>(null);
  const suggestions = rankSuggestedPeers(currentUser, students, followingIds, 4);
  const trendingOpps = opportunities.slice(0, 3);

  async function handleQuickFollow(targetUid: string) {
    if (followBusy) return;
    setFollowBusy(targetUid);
    try {
      await toggleFollowStudent(currentUser.uid, targetUid, false);
    } finally {
      setFollowBusy(null);
    }
  }

  return (
    <aside className="hidden w-[300px] shrink-0 xl:block">
      <div className="sticky top-6 space-y-5">
        {/* Suggested Peers */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Suggested peers
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              View all
            </button>
          </div>

          {suggestions.length === 0 ? (
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Add skills to your profile to discover peers with matching interests.
            </p>
          ) : (
            <div className="space-y-3.5">
              {suggestions.map(({ student, sharedSkillsCount, sameCollege }) => (
                <div key={student.uid} className="flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectStudent(student.uid)}
                    className="flex min-w-0 items-center gap-2.5 text-left group"
                  >
                    <Avatar name={student.fullName} src={student.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
                        {student.fullName}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {sharedSkillsCount > 0
                          ? `${sharedSkillsCount} shared skill${sharedSkillsCount > 1 ? 's' : ''}`
                          : sameCollege
                            ? 'Same college'
                            : student.department}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickFollow(student.uid)}
                    disabled={followBusy === student.uid}
                    aria-label={`Follow ${student.fullName}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition-colors hover:bg-blue-600 hover:text-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-blue-600"
                  >
                    {followBusy === student.uid ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UserPlus className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Trending Opportunities */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Latest opportunities
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Explore
            </button>
          </div>

          {trendingOpps.length === 0 ? (
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              No internships or hackathons posted yet. Share one from the Opportunities tab.
            </p>
          ) : (
            <div className="space-y-3.5 divide-y divide-slate-100 dark:divide-slate-800">
              {trendingOpps.map((opp, idx) => (
                <button
                  key={opp.id}
                  type="button"
                  onClick={() => onNavigate('opportunities')}
                  className={`block w-full text-left group ${idx > 0 ? 'pt-3.5' : ''}`}
                >
                  <p className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                    {formatOpportunityTypeLabel(opp.type)}
                    {opp.deadline ? ` · Due ${opp.deadline}` : ''}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
                    {opp.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {opp.organization}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Quiet Footer */}
        <footer className="px-2 text-xs text-slate-500 dark:text-slate-400">
          <p className="font-medium text-slate-600 dark:text-slate-300">
            SkillMate
          </p>
          <p className="mt-0.5">Your Skills. Your Network. Your Opportunities.</p>
          <button
            type="button"
            onClick={() => onNavigate('teammates')}
            className="mt-2 inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Find a hackathon team
            <ArrowRight className="h-3 w-3" />
          </button>
        </footer>
      </div>
    </aside>
  );
}
