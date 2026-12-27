import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Loader2, LogOut } from 'lucide-react';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { COMMON_DEPARTMENTS, YEAR_OF_STUDY_OPTIONS } from '../types';
import {
  hasFieldErrors,
  normalizeUsername,
  validateProfileCompletion,
  type FieldErrors,
} from '../utils/validation';
import { BrandMark } from './BrandMark';

export function CompleteProfileScreen() {
  const { user, pendingDraft, completeStudentProfile, logout } = useAuth();

  const [fullName, setFullName] = useState(
    pendingDraft?.fullName || user?.displayName || ''
  );
  const [username, setUsername] = useState(
    pendingDraft?.username ||
      normalizeUsername((user?.email ?? '').split('@')[0] || '')
  );
  const [registerNumber, setRegisterNumber] = useState(pendingDraft?.registerNumber || '');
  const [collegeName, setCollegeName] = useState(pendingDraft?.collegeName || '');
  const [department, setDepartment] = useState(pendingDraft?.department || '');
  const [yearOfStudy, setYearOfStudy] = useState(pendingDraft?.yearOfStudy || '');
  const [phoneNumber, setPhoneNumber] = useState(pendingDraft?.phoneNumber || '');
  const [skillsInput, setSkillsInput] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<string>>({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError('');

    const payload = {
      fullName,
      username: normalizeUsername(username),
      registerNumber,
      collegeName,
      department,
      yearOfStudy,
      phoneNumber,
      skillsInput,
    };

    const errors = validateProfileCompletion(payload);
    setFieldErrors(errors);
    if (hasFieldErrors(errors)) return;

    setSaving(true);
    try {
      await completeStudentProfile(payload);
    } catch (err) {
      setServerError(formatAuthError(err));
    } finally {
      setSaving(false);
    }
  }

  const inputBase =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500';
  const labelBase = 'mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300';
  const errBase = 'mt-1 text-xs text-red-600 dark:text-red-400';

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <div className="mx-auto max-w-xl">
        <div className="mb-8 flex items-center justify-between">
          <BrandMark />
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Complete your student profile
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Signed in as <span className="font-medium text-slate-900 dark:text-slate-200">{user?.email}</span>. Add your campus details to join the SkillMate community.
          </p>

          {serverError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cp-name" className={labelBase}>
                  Full name
                </label>
                <input
                  id="cp-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={inputBase}
                />
                {fieldErrors.fullName && <p className={errBase}>{fieldErrors.fullName}</p>}
              </div>

              <div>
                <label htmlFor="cp-username" className={labelBase}>
                  Unique username
                </label>
                <input
                  id="cp-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                  placeholder="your_handle"
                  className={`${inputBase} font-mono`}
                />
                {fieldErrors.username && <p className={errBase}>{fieldErrors.username}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cp-reg" className={labelBase}>
                  Register number
                </label>
                <input
                  id="cp-reg"
                  type="text"
                  value={registerNumber}
                  onChange={(e) => setRegisterNumber(e.target.value)}
                  placeholder="CS24B1042"
                  className={`${inputBase} font-mono uppercase`}
                />
                {fieldErrors.registerNumber && (
                  <p className={errBase}>{fieldErrors.registerNumber}</p>
                )}
              </div>

              <div>
                <label htmlFor="cp-phone" className={labelBase}>
                  Phone number
                </label>
                <input
                  id="cp-phone"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+91 98765 43210"
                  className={inputBase}
                />
                {fieldErrors.phoneNumber && <p className={errBase}>{fieldErrors.phoneNumber}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="cp-college" className={labelBase}>
                College or university name
              </label>
              <input
                id="cp-college"
                type="text"
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                placeholder="State Institute of Technology"
                className={inputBase}
              />
              {fieldErrors.collegeName && <p className={errBase}>{fieldErrors.collegeName}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cp-dept" className={labelBase}>
                  Department
                </label>
                <input
                  id="cp-dept"
                  list="cp-departments"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Computer Science & Engineering"
                  className={inputBase}
                />
                <datalist id="cp-departments">
                  {COMMON_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept} />
                  ))}
                </datalist>
                {fieldErrors.department && <p className={errBase}>{fieldErrors.department}</p>}
              </div>

              <div>
                <label htmlFor="cp-year" className={labelBase}>
                  Year of study
                </label>
                <select
                  id="cp-year"
                  value={yearOfStudy}
                  onChange={(e) => setYearOfStudy(e.target.value)}
                  className={inputBase}
                >
                  <option value="">Select year</option>
                  {YEAR_OF_STUDY_OPTIONS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
                {fieldErrors.yearOfStudy && <p className={errBase}>{fieldErrors.yearOfStudy}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="cp-skills" className={labelBase}>
                Core skills (comma-separated, optional)
              </label>
              <input
                id="cp-skills"
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="React, Python, UI/UX Design, Robotics"
                className={inputBase}
              />
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Email, phone number, and register number are stored privately and never shown to other students.
            </p>

            <button
              type="submit"
              disabled={saving}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Enter SkillMate
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
