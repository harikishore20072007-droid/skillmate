import { useState, type FormEvent } from 'react';
import { AlertCircle, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  createOpportunityAsAdmin,
  deleteOpportunityAsAdmin,
  updateOpportunityAsAdmin,
} from '../../services/adminService';
import type {
  AdminRecord,
  Opportunity,
  OpportunityMode,
  OpportunityType,
} from '../../types';
import {
  formatOpportunityTypeLabel,
  hasFieldErrors,
  MAX_LENGTHS,
  parseSkills,
  validateOpportunityInput,
  type FieldErrors,
} from '../../utils/validation';
import { ConfirmActionModal } from './ConfirmActionModal';

interface AdminOpportunitiesPanelProps {
  admin: AdminRecord;
  opportunities: Opportunity[];
}

export function AdminOpportunitiesPanel({
  admin,
  opportunities,
}: AdminOpportunitiesPanelProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState<Opportunity | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Opportunity | null>(null);

  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [type, setType] = useState<OpportunityType>('internship');
  const [mode, setMode] = useState<OpportunityMode>('remote');
  const [location, setLocation] = useState('');
  const [deadline, setDeadline] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [description, setDescription] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [formErrors, setFormErrors] = useState<FieldErrors<string>>({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditingOpp(null);
    setTitle('');
    setOrganization('');
    setType('internship');
    setMode('remote');
    setLocation('');
    setDeadline('');
    setApplyUrl('');
    setDescription('');
    setSkillsInput('');
    setFormErrors({});
    setServerError('');
    setModalOpen(true);
  }

  function openEdit(opp: Opportunity) {
    setEditingOpp(opp);
    setTitle(opp.title);
    setOrganization(opp.organization);
    setType(opp.type);
    setMode(opp.mode);
    setLocation(opp.location);
    setDeadline(opp.deadline);
    setApplyUrl(opp.applyUrl);
    setDescription(opp.description);
    setSkillsInput(opp.skills.join(', '));
    setFormErrors({});
    setServerError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError('');
    const errors = validateOpportunityInput({
      title,
      organization,
      type,
      mode,
      location,
      deadline,
      applyUrl,
      description,
    });
    setFormErrors(errors);
    if (hasFieldErrors(errors)) return;

    const payload = {
      title,
      organization,
      type,
      mode,
      location,
      deadline,
      applyUrl,
      description,
      skills: parseSkills(skillsInput, MAX_LENGTHS.postSkills),
    };

    setSaving(true);
    try {
      if (editingOpp) {
        await updateOpportunityAsAdmin(admin, editingOpp.id, payload);
      } else {
        await createOpportunityAsAdmin(admin, payload);
      }
      setModalOpen(false);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to save opportunity.');
    } finally {
      setSaving(false);
    }
  }

  const inputBase =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Opportunity management
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Add, edit, and remove internships, hackathons, workshops, fellowships, and competitions.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Add opportunity
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {opportunities.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No opportunities published yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Title &amp; organization</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {opportunities.map((opp) => (
                  <tr key={opp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {opp.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {opp.organization}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-blue-600 dark:text-blue-400">
                      {formatOpportunityTypeLabel(opp.type)}
                    </td>
                    <td className="px-4 py-3.5 text-xs capitalize text-slate-700 dark:text-slate-300">
                      {opp.mode}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {opp.deadline || 'Open'}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(opp)}
                          aria-label={`Edit ${opp.title}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(opp)}
                          aria-label={`Delete ${opp.title}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 px-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-opp-modal-title"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-6 shadow-xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="admin-opp-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                {editingOpp ? 'Edit opportunity' : 'Add opportunity'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {serverError && (
              <div className="mb-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="adm-opp-title" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Title
                </label>
                <input
                  id="adm-opp-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputBase}
                />
                {formErrors.title && <p className="mt-1 text-xs text-red-600">{formErrors.title}</p>}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="adm-opp-org" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Organization
                  </label>
                  <input
                    id="adm-opp-org"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className={inputBase}
                  />
                  {formErrors.organization && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.organization}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="adm-opp-type" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Category
                  </label>
                  <select
                    id="adm-opp-type"
                    value={type}
                    onChange={(e) => setType(e.target.value as OpportunityType)}
                    className={inputBase}
                  >
                    <option value="internship">Internship</option>
                    <option value="hackathon">Hackathon</option>
                    <option value="workshop">Workshop</option>
                    <option value="competition">Competition</option>
                    <option value="fellowship">Fellowship</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="adm-opp-mode" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Mode
                  </label>
                  <select
                    id="adm-opp-mode"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as OpportunityMode)}
                    className={inputBase}
                  >
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">On-site</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="adm-opp-loc" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Location
                  </label>
                  <input
                    id="adm-opp-loc"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className={inputBase}
                  />
                </div>
                <div>
                  <label htmlFor="adm-opp-dl" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Deadline
                  </label>
                  <input
                    id="adm-opp-dl"
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className={inputBase}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="adm-opp-desc" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Description
                </label>
                <textarea
                  id="adm-opp-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={inputBase}
                />
                {formErrors.description && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.description}</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="adm-opp-skills" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Skills (comma-separated)
                  </label>
                  <input
                    id="adm-opp-skills"
                    value={skillsInput}
                    onChange={(e) => setSkillsInput(e.target.value)}
                    className={inputBase}
                  />
                </div>
                <div>
                  <label htmlFor="adm-opp-url" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Application URL
                  </label>
                  <input
                    id="adm-opp-url"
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
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingOpp ? 'Save changes' : 'Create listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete opportunity?"
        description={`Remove "${deleteTarget?.title ?? ''}" from SkillMate permanently?`}
        confirmLabel="Delete opportunity"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteOpportunityAsAdmin(admin, deleteTarget.id, deleteTarget.title);
        }}
      />
    </div>
  );
}
