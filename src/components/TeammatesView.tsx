import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  applyToTeammateCall,
  createTeammateCall,
  deleteTeammateCall,
  loadCallApplications,
  toggleTeammateCallStatus,
  updateApplicationStatus,
} from '../services/skillmateService';
import type { StudentProfile, TeamApplication, TeammateCall } from '../types';
import { filterTeammateCalls } from '../utils/filters';
import {
  formatRelativeTime,
  hasFieldErrors,
  MAX_LENGTHS,
  parseSkills,
  validateTeammateCallInput,
  type FieldErrors,
} from '../utils/validation';

interface TeammatesViewProps {
  calls: TeammateCall[];
  loading: boolean;
  currentUser: StudentProfile;
}

export function TeammatesView({ calls, loading, currentUser }: TeammatesViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('open');
  const [skillFilter, setSkillFilter] = useState('');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  // Create form state
  const [title, setTitle] = useState('');
  const [eventOrProject, setEventOrProject] = useState('');
  const [description, setDescription] = useState('');
  const [neededSkillsInput, setNeededSkillsInput] = useState('');
  const [teamSize, setTeamSize] = useState(4);
  const [deadline, setDeadline] = useState('');
  const [formErrors, setFormErrors] = useState<FieldErrors<string>>({});
  const [createBusy, setCreateBusy] = useState(false);
  const [createErr, setCreateErr] = useState('');

  // Apply modal state
  const [applyTarget, setApplyTarget] = useState<TeammateCall | null>(null);
  const [applyMessage, setApplyMessage] = useState('');
  const [applySkills, setApplySkills] = useState(currentUser.skills.slice(0, 5).join(', '));
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState('');

  // Owner applicants viewer
  const [applicantsCallId, setApplicantsCallId] = useState<string | null>(null);
  const [applicants, setApplicants] = useState<TeamApplication[]>([]);
  const [applicantsLoading, setApplicantsLoading] = useState(false);

  const visibleCalls = useMemo(
    () =>
      filterTeammateCalls(calls, {
        status: statusFilter,
        skill: skillFilter,
        search,
      }),
    [calls, statusFilter, skillFilter, search]
  );

  async function handleCreateCall(e: FormEvent) {
    e.preventDefault();
    setCreateErr('');
    const neededSkills = parseSkills(neededSkillsInput, MAX_LENGTHS.postSkills);
    const errors = validateTeammateCallInput({
      title,
      eventOrProject,
      description,
      teamSize,
      neededSkills,
    });
    setFormErrors(errors);
    if (hasFieldErrors(errors)) return;

    setCreateBusy(true);
    try {
      await createTeammateCall(currentUser, {
        title,
        eventOrProject,
        description,
        neededSkills,
        teamSize,
        deadline,
      });
      setTitle('');
      setEventOrProject('');
      setDescription('');
      setNeededSkillsInput('');
      setTeamSize(4);
      setDeadline('');
      setCreateOpen(false);
    } catch (err) {
      setCreateErr(err instanceof Error ? err.message : 'Unable to post teammate call.');
    } finally {
      setCreateBusy(false);
    }
  }

  async function handleApplySubmit(e: FormEvent) {
    e.preventDefault();
    if (!applyTarget || applyMessage.trim().length < 5) {
      setApplyFeedback('Write a brief note (at least 5 characters) explaining how you can contribute.');
      return;
    }
    setApplyBusy(true);
    setApplyFeedback('');
    try {
      await applyToTeammateCall(applyTarget.id, currentUser, applyMessage, applySkills);
      setApplyMessage('');
      setApplyTarget(null);
    } catch (err) {
      setApplyFeedback(err instanceof Error ? err.message : 'Could not submit application.');
    } finally {
      setApplyBusy(false);
    }
  }

  async function handleViewApplicants(callId: string) {
    if (applicantsCallId === callId) {
      setApplicantsCallId(null);
      return;
    }
    setApplicantsCallId(callId);
    setApplicantsLoading(true);
    try {
      const list = await loadCallApplications(callId);
      setApplicants(list);
    } catch {
      setApplicants([]);
    } finally {
      setApplicantsLoading(false);
    }
  }

  async function handleDecision(callId: string, applicantId: string, status: 'accepted' | 'declined') {
    await updateApplicationStatus(callId, applicantId, status);
    setApplicants((prev) =>
      prev.map((a) => (a.applicantId === applicantId ? { ...a, status } : a))
    );
  }

  const inputBase =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Find teammates
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Team up for hackathons, research labs, and capstone projects.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Recruit teammates
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Filter teammate calls by status"
          className="flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800/80"
        >
          {(['open', 'closed', 'all'] as const).map((st) => (
            <button
              key={st}
              type="button"
              role="tab"
              aria-selected={statusFilter === st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
          placeholder="Skill needed..."
          aria-label="Filter by needed skill"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none sm:w-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
        />

        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events or projects..."
            aria-label="Search teammate calls"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Calls List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : visibleCalls.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <Users className="mx-auto mb-3 h-7 w-7 text-slate-400" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            No teammate calls found
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Post an open role for your next hackathon or capstone team.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleCalls.map((call) => {
            const isOwner = call.authorId === currentUser.uid;
            const showApplicants = applicantsCallId === call.id;

            return (
              <article
                key={call.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {call.eventOrProject} · Team of <span className="tabular-nums">{call.teamSize}</span>
                      {call.deadline ? ` · Due ${call.deadline}` : ''}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                      {call.title}
                    </h3>
                  </div>

                  <span
                    className={`text-xs font-semibold capitalize ${
                      call.status === 'open'
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {call.status}
                  </span>
                </div>

                <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {call.description}
                </p>

                <p className="mt-3 text-xs font-medium text-violet-600 dark:text-violet-400">
                  Looking for: {call.neededSkills.join(' · ')}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Posted by <span className="font-semibold text-slate-800 dark:text-slate-200">{call.authorName}</span> · {call.authorCollege} · {formatRelativeTime(call.createdAt)} ·{' '}
                    <span className="tabular-nums">{call.applicantsCount} applicants</span>
                  </p>

                  {isOwner ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleViewApplicants(call.id)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        {showApplicants ? 'Hide applicants' : 'View applicants'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toggleTeammateCallStatus(
                            call.id,
                            call.status === 'open' ? 'closed' : 'open'
                          )
                        }
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50"
                      >
                        {call.status === 'open' ? 'Close' : 'Reopen'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTeammateCall(call.id)}
                        aria-label={`Delete call ${call.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    call.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => {
                          setApplyFeedback('');
                          setApplyTarget(call);
                        }}
                        className="rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                      >
                        Apply to join
                      </button>
                    )
                  )}
                </div>

                {showApplicants && isOwner && (
                  <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                    {applicantsLoading ? (
                      <p className="text-xs text-slate-500">Loading applicants...</p>
                    ) : applicants.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No applications received yet.
                      </p>
                    ) : (
                      applicants.map((app) => (
                        <div
                          key={app.id}
                          className="flex flex-col gap-2 rounded-xl bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between dark:bg-slate-950/70"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {app.applicantName}{' '}
                              <span className="font-mono font-normal text-slate-500">
                                @{app.applicantUsername}
                              </span>{' '}
                              · {app.applicantCollege}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                              {app.message}
                            </p>
                            {app.skills.length > 0 && (
                              <p className="mt-1 text-[11px] text-slate-500">
                                {app.skills.join(' · ')}
                              </p>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {app.status === 'pending' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDecision(call.id, app.applicantId, 'accepted')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                                >
                                  <Check className="h-3 w-3" />
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDecision(call.id, app.applicantId, 'declined')}
                                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                                >
                                  Decline
                                </button>
                              </>
                            ) : (
                              <span className="text-xs font-semibold capitalize text-slate-600 dark:text-slate-400">
                                {app.status}
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Create Teammate Call Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-call-title"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-6 shadow-xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="create-call-title" className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Recruit teammates
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {createErr && (
              <div className="mb-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {createErr}
              </div>
            )}

            <form onSubmit={handleCreateCall} className="space-y-4" noValidate>
              <div>
                <label htmlFor="tc-title" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Team call title
                </label>
                <input
                  id="tc-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Looking for a Flutter & ML teammate"
                  className={inputBase}
                />
                {formErrors.title && <p className="mt-1 text-xs text-red-600">{formErrors.title}</p>}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="tc-event" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Hackathon or project
                  </label>
                  <input
                    id="tc-event"
                    type="text"
                    value={eventOrProject}
                    onChange={(e) => setEventOrProject(e.target.value)}
                    placeholder="Smart India Hackathon"
                    className={inputBase}
                  />
                  {formErrors.eventOrProject && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.eventOrProject}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="tc-size" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Target team size
                  </label>
                  <input
                    id="tc-size"
                    type="number"
                    min={2}
                    max={12}
                    value={teamSize}
                    onChange={(e) => setTeamSize(Number(e.target.value))}
                    className={`${inputBase} tabular-nums`}
                  />
                  {formErrors.teamSize && <p className="mt-1 text-xs text-red-600">{formErrors.teamSize}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="tc-desc" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  What you are building
                </label>
                <textarea
                  id="tc-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Outline the idea, roles already filled, and expectations."
                  className={inputBase}
                />
                {formErrors.description && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.description}</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="tc-skills" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Skills needed (comma-separated)
                  </label>
                  <input
                    id="tc-skills"
                    type="text"
                    value={neededSkillsInput}
                    onChange={(e) => setNeededSkillsInput(e.target.value)}
                    placeholder="Flutter, Python, UI/UX"
                    className={inputBase}
                  />
                  {formErrors.neededSkills && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.neededSkills}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="tc-deadline" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Deadline (optional)
                  </label>
                  <input
                    id="tc-deadline"
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className={inputBase}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createBusy}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {createBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Publish call
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Apply Modal */}
      {applyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-modal-title"
        >
          <div className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white p-6 shadow-xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="apply-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Apply to join team
              </h2>
              <button
                type="button"
                onClick={() => setApplyTarget(null)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-4 text-xs text-slate-600 dark:text-slate-400">
              {applyTarget.title} · {applyTarget.eventOrProject}
            </p>

            {applyFeedback && (
              <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {applyFeedback}
              </p>
            )}

            <form onSubmit={handleApplySubmit} className="space-y-4">
              <div>
                <label htmlFor="apply-msg" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Short introduction
                </label>
                <textarea
                  id="apply-msg"
                  rows={3}
                  value={applyMessage}
                  onChange={(e) => setApplyMessage(e.target.value)}
                  placeholder="Share relevant projects or how you would like to contribute."
                  className={inputBase}
                />
              </div>
              <div>
                <label htmlFor="apply-skills" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Your relevant skills
                </label>
                <input
                  id="apply-skills"
                  type="text"
                  value={applySkills}
                  onChange={(e) => setApplySkills(e.target.value)}
                  className={inputBase}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setApplyTarget(null)}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={applyBusy}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {applyBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Submit application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
