import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Bookmark,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createOpportunity,
  deleteOpportunity,
  toggleSaveOpportunity,
} from '../services/skillmateService';
import type {
  Opportunity,
  OpportunityMode,
  OpportunityType,
  StudentProfile,
} from '../types';
import { filterOpportunities } from '../utils/filters';
import {
  formatOpportunityTypeLabel,
  hasFieldErrors,
  MAX_LENGTHS,
  parseSkills,
  validateOpportunityInput,
  type FieldErrors,
} from '../utils/validation';

interface OpportunitiesViewProps {
  opportunities: Opportunity[];
  loading: boolean;
  currentUser: StudentProfile;
  savedIds: Set<string>;
}

const OPP_TABS: Array<{ value: 'all' | 'saved' | OpportunityType; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'internship', label: 'Internships' },
  { value: 'hackathon', label: 'Hackathons' },
  { value: 'workshop', label: 'Workshops' },
  { value: 'fellowship', label: 'Fellowships' },
  { value: 'competition', label: 'Competitions' },
  { value: 'saved', label: 'Saved' },
];

export function OpportunitiesView({
  opportunities,
  loading,
  currentUser,
  savedIds,
}: OpportunitiesViewProps) {
  const [tab, setTab] = useState<'all' | 'saved' | OpportunityType>('all');
  const [mode, setMode] = useState<'all' | OpportunityMode>('all');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  // Create form
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [type, setType] = useState<OpportunityType>('internship');
  const [oppMode, setOppMode] = useState<OpportunityMode>('remote');
  const [location, setLocation] = useState('');
  const [deadline, setDeadline] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [description, setDescription] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [formErrors, setFormErrors] = useState<FieldErrors<string>>({});
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState('');
  const [busySaveId, setBusySaveId] = useState<string | null>(null);

  const visible = useMemo(
    () =>
      filterOpportunities(opportunities, {
        type: tab,
        mode,
        search,
        savedIds,
      }),
    [opportunities, tab, mode, search, savedIds]
  );

  async function handleSaveToggle(id: string) {
    if (busySaveId) return;
    setBusySaveId(id);
    try {
      await toggleSaveOpportunity(currentUser.uid, id, savedIds.has(id));
    } finally {
      setBusySaveId(null);
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setCreateError('');
    const errors = validateOpportunityInput({
      title,
      organization,
      type,
      mode: oppMode,
      location,
      deadline,
      applyUrl,
      description,
    });
    setFormErrors(errors);
    if (hasFieldErrors(errors)) return;

    setCreateBusy(true);
    try {
      await createOpportunity(currentUser, {
        title,
        organization,
        type,
        mode: oppMode,
        location,
        deadline,
        applyUrl,
        description,
        skills: parseSkills(skillsInput, MAX_LENGTHS.postSkills),
      });
      setTitle('');
      setOrganization('');
      setLocation('');
      setDeadline('');
      setApplyUrl('');
      setDescription('');
      setSkillsInput('');
      setCreateOpen(false);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to share opportunity.');
    } finally {
      setCreateBusy(false);
    }
  }

  const inputBase =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Opportunities
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Discover internships, hackathons, fellowships, and campus workshops.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Share opportunity
        </button>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div
          role="tablist"
          aria-label="Filter opportunities"
          className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800/80"
        >
          {OPP_TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              onClick={() => setTab(item.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === item.value
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {item.label}
              {item.value === 'saved' && savedIds.size > 0 ? ` (${savedIds.size})` : ''}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, organizations, or skills..."
              aria-label="Search opportunities"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as 'all' | OpportunityMode)}
            aria-label="Filter by work mode"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="all">Any mode</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>
        </div>
      </div>

      {/* Listings */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            {tab === 'saved' ? 'No saved opportunities yet' : 'No opportunities match your filter'}
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {tab === 'saved'
              ? 'Bookmark internships or hackathons to track deadlines here.'
              : 'Share an internship or campus hackathon with your network.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((opp) => {
            const isSaved = savedIds.has(opp.id);
            const isOwner = opp.authorId === currentUser.uid;
            return (
              <article
                key={opp.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-blue-600 dark:text-blue-400">
                        {formatOpportunityTypeLabel(opp.type)}
                      </span>{' '}
                      · <span className="capitalize">{opp.mode}</span>
                      {opp.location ? ` · ${opp.location}` : ''}
                      {opp.deadline ? ` · Due ${opp.deadline}` : ''}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                      {opp.title}
                    </h3>
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      {opp.organization}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSaveToggle(opp.id)}
                      disabled={busySaveId === opp.id}
                      aria-label={isSaved ? `Unsave ${opp.title}` : `Save ${opp.title}`}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                        isSaved
                          ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400'
                          : 'text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                      }`}
                    >
                      <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => deleteOpportunity(opp.id)}
                        aria-label={`Delete ${opp.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {opp.description}
                </p>

                {opp.skills.length > 0 && (
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    {opp.skills.join(' · ')}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Shared by {opp.authorName} · {opp.authorCollege}
                  </p>

                  {opp.applyUrl && (
                    <a
                      href={opp.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
                    >
                      Apply externally
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Share Opportunity Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-opp-title"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-6 shadow-xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="create-opp-title" className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Share an opportunity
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

            {createError && (
              <div className="mb-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {createError}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4" noValidate>
              <div>
                <label htmlFor="opp-title" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Opportunity title
                </label>
                <input
                  id="opp-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Summer Software Engineering Intern"
                  className={inputBase}
                />
                {formErrors.title && <p className="mt-1 text-xs text-red-600">{formErrors.title}</p>}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="opp-org" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Organization / host
                  </label>
                  <input
                    id="opp-org"
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="OpenGrid Labs"
                    className={inputBase}
                  />
                  {formErrors.organization && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.organization}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="opp-type" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Category
                  </label>
                  <select
                    id="opp-type"
                    value={type}
                    onChange={(e) => setType(e.target.value as OpportunityType)}
                    className={inputBase}
                  >
                    <option value="internship">Internship</option>
                    <option value="hackathon">Hackathon</option>
                    <option value="workshop">Workshop</option>
                    <option value="fellowship">Fellowship</option>
                    <option value="competition">Competition</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="opp-mode" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Mode
                  </label>
                  <select
                    id="opp-mode"
                    value={oppMode}
                    onChange={(e) => setOppMode(e.target.value as OpportunityMode)}
                    className={inputBase}
                  >
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">On-site</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="opp-loc" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Location
                  </label>
                  <input
                    id="opp-loc"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Remote / City"
                    className={inputBase}
                  />
                </div>
                <div>
                  <label htmlFor="opp-deadline" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Deadline
                  </label>
                  <input
                    id="opp-deadline"
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className={inputBase}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="opp-desc" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Summary &amp; eligibility
                </label>
                <textarea
                  id="opp-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the role, stipend or prizes, and who should apply."
                  className={inputBase}
                />
                {formErrors.description && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.description}</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="opp-skills" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Skills (comma-separated)
                  </label>
                  <input
                    id="opp-skills"
                    type="text"
                    value={skillsInput}
                    onChange={(e) => setSkillsInput(e.target.value)}
                    placeholder="React, Python, Data Science"
                    className={inputBase}
                  />
                </div>
                <div>
                  <label htmlFor="opp-url" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Application URL (optional)
                  </label>
                  <input
                    id="opp-url"
                    type="url"
                    value={applyUrl}
                    onChange={(e) => setApplyUrl(e.target.value)}
                    placeholder="https://..."
                    className={inputBase}
                  />
                  {formErrors.applyUrl && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.applyUrl}</p>
                  )}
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
                  Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
