import { useMemo, useState } from 'react';
import { Loader2, Search, UserCheck, UserPlus } from 'lucide-react';
import { toggleFollowStudent } from '../services/skillmateService';
import { YEAR_OF_STUDY_OPTIONS, type StudentProfile } from '../types';
import { collectUniqueValues, filterStudents } from '../utils/filters';
import { Avatar } from './Avatar';

interface DiscoverViewProps {
  students: StudentProfile[];
  loading: boolean;
  currentUser: StudentProfile;
  followingIds: Set<string>;
  onSelectStudent: (uid: string) => void;
}

export function DiscoverView({
  students,
  loading,
  currentUser,
  followingIds,
  onSelectStudent,
}: DiscoverViewProps) {
  const [search, setSearch] = useState('');
  const [skill, setSkill] = useState('');
  const [college, setCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const colleges = useMemo(
    () => collectUniqueValues(students.map((s) => s.collegeName)),
    [students]
  );
  const departments = useMemo(
    () => collectUniqueValues(students.map((s) => s.department)),
    [students]
  );
  const topSkills = useMemo(
    () => collectUniqueValues(students.flatMap((s) => s.skills)).slice(0, 10),
    [students]
  );

  const results = useMemo(
    () =>
      filterStudents(
        students,
        { search, skill, college, department, year, openOnly },
        currentUser.uid
      ),
    [students, search, skill, college, department, year, openOnly, currentUser.uid]
  );

  async function handleFollow(target: StudentProfile) {
    if (busyUid) return;
    setActionError('');
    setBusyUid(target.uid);
    try {
      await toggleFollowStudent(
        currentUser.uid,
        target.uid,
        followingIds.has(target.uid)
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update follow.');
    } finally {
      setBusyUid(null);
    }
  }

  function clearFilters() {
    setSearch('');
    setSkill('');
    setCollege('');
    setDepartment('');
    setYear('');
    setOpenOnly(false);
  }

  const selectCls =
    'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Discover students
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Find peers across colleges by skill, department, and year of study.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, @username, skill, or college..."
            aria-label="Search students"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            placeholder="Filter by skill..."
            aria-label="Filter by skill"
            className={`${selectCls} w-36`}
          />

          <select
            value={college}
            onChange={(e) => setCollege(e.target.value)}
            aria-label="Filter by college"
            className={selectCls}
          >
            <option value="">All colleges</option>
            {colleges.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            aria-label="Filter by department"
            className={selectCls}
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            aria-label="Filter by year of study"
            className={selectCls}
          >
            <option value="">All years</option>
            {YEAR_OF_STUDY_OPTIONS.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={openOnly}
              onChange={(e) => setOpenOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            Open to collaborate
          </label>
        </div>

        {topSkills.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {topSkills.map((sk) => {
              const active = skill.toLowerCase() === sk.toLowerCase();
              return (
                <button
                  key={sk}
                  type="button"
                  onClick={() => setSkill(active ? '' : sk)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {sk}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {actionError && (
        <p className="text-xs text-red-600 dark:text-red-400">{actionError}</p>
      )}

      {/* Results */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            No matching students yet
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Invite classmates to join SkillMate or widen your filters.
          </p>
          {(search || skill || college || department || year || openOnly) && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {results.map((student) => {
            const isFollowing = followingIds.has(student.uid);
            return (
              <article
                key={student.uid}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectStudent(student.uid)}
                      className="flex min-w-0 items-center gap-3 text-left group"
                    >
                      <Avatar name={student.fullName} src={student.avatarUrl} size="md" />
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-sm font-bold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
                          {student.fullName}
                        </h3>
                        <p className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                          @{student.username}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleFollow(student)}
                      disabled={busyUid === student.uid}
                      className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isFollowing
                          ? 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      {busyUid === student.uid ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isFollowing ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          Following
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" />
                          Follow
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                    {student.collegeName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {student.department} · {student.yearOfStudy}
                  </p>

                  {student.skills.length > 0 && (
                    <p className="mt-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {student.skills.slice(0, 5).join(' · ')}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <span className="tabular-nums">
                    {student.followersCount} followers · {student.postsCount} posts
                  </span>
                  {student.openToCollaborate && (
                    <span className="font-semibold text-violet-600 dark:text-violet-400">
                      Open to teams
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
