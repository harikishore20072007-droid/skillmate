import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  Sun,
} from 'lucide-react';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { COMMON_DEPARTMENTS, YEAR_OF_STUDY_OPTIONS } from '../types';
import {
  hasFieldErrors,
  normalizeUsername,
  validateRegistration,
  type FieldErrors,
} from '../utils/validation';
import { BrandMark } from './BrandMark';

const AUTH_HERO_IMAGE = '/src/assets/images/auth_hero_campus_1797922699394.jpg';

type AuthMode = 'signin' | 'register';

export function AuthScreen() {
  const { signInWithEmail, registerWithEmail, signInWithGoogle } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [heroError, setHeroError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Sign-in state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Registration state (all 9 required student fields)
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [registerNumber, setRegisterNumber] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [department, setDepartment] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<string>>({});

  function switchMode(next: AuthMode) {
    setMode(next);
    setServerError('');
    setFieldErrors({});
  }

  async function handleSignIn(e: FormEvent) {
    e.preventDefault();
    setServerError('');
    if (!loginEmail.trim() || !loginPassword) {
      setServerError('Enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      await signInWithEmail(loginEmail, loginPassword);
    } catch (err) {
      setServerError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setServerError('');

    const payload = {
      fullName,
      username: normalizeUsername(username),
      email,
      password,
      registerNumber,
      collegeName,
      department,
      yearOfStudy,
      phoneNumber,
    };

    const errors = validateRegistration(payload);
    setFieldErrors(errors);
    if (hasFieldErrors(errors)) {
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail(payload);
    } catch (err) {
      setServerError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setServerError('');
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setServerError(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  }

  const inputBase =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500';
  const labelBase =
    'mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300';
  const errBase = 'mt-1 text-xs text-red-600 dark:text-red-400';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <div className="grid min-h-screen lg:grid-cols-12">
        {/* Editorial Left Panel (Desktop) */}
        <aside className="relative hidden overflow-hidden bg-slate-900 lg:sticky lg:top-0 lg:col-span-5 lg:flex lg:h-screen lg:flex-col lg:justify-between">
          {!heroError ? (
            <img
              src={AUTH_HERO_IMAGE}
              alt="College engineering students collaborating on a robotics prototype in a sunlit innovation lab"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="absolute inset-0 h-full w-full object-cover object-[center_28%]"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-slate-900 to-violet-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 via-40% to-slate-950/25" />

          <div className="relative z-10 p-10">
            <span className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-white">
              <svg
                width="28"
                height="28"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect width="32" height="32" rx="9" fill="url(#skillmate_auth_grad)" />
                <path
                  d="M9.5 18.5C9.5 14.91 12.41 12 16 12C17.85 12 19.52 12.77 20.7 14"
                  stroke="white"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M22.5 13.5C22.5 17.09 19.59 20 16 20C14.15 20 12.48 19.23 11.3 18"
                  stroke="#E0E7FF"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="11" cy="21" r="2" fill="white" />
                <circle cx="21" cy="11" r="2" fill="white" />
                <defs>
                  <linearGradient
                    id="skillmate_auth_grad"
                    x1="0"
                    y1="0"
                    x2="32"
                    y2="32"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#2563EB" />
                    <stop offset="1" stopColor="#7C3AED" />
                  </linearGradient>
                </defs>
              </svg>
              SkillMate
            </span>
          </div>

          <div className="relative z-10 p-10">
            <p className="text-xs font-semibold tracking-wide text-blue-200">
              Your Skills. Your Network. Your Opportunities.
            </p>
            <h1 className="mt-2.5 max-w-md text-balance font-display text-2xl font-bold leading-snug tracking-tight text-white xl:text-[30px]">
              Where campus builders share work and form stronger teams.
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-200/95">
              Showcase projects and research milestones, discover peers by skill across universities, recruit hackathon teammates, and bookmark curated internships.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/15 pt-5 text-xs text-slate-200/85">
              <span>Project Showcase</span>
              <span aria-hidden="true">·</span>
              <span>Skill Discovery</span>
              <span aria-hidden="true">·</span>
              <span>Team Finder</span>
              <span aria-hidden="true">·</span>
              <span>Opportunities</span>
            </div>
          </div>
        </aside>

        {/* Form Column */}
        <main className="flex flex-col justify-between px-5 py-6 sm:px-10 lg:col-span-7 lg:px-16 lg:py-8">
          <div className="flex items-center justify-between">
            <div className="lg:hidden">
              <BrandMark />
            </div>
            <div className="hidden lg:block" />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>

          <div className="mx-auto my-5 w-full max-w-xl">
            <div className="mb-5">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-[28px]">
                {mode === 'signin' ? 'Welcome back to SkillMate' : 'Create your student account'}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {mode === 'signin'
                  ? 'Sign in to view projects, connect with peers, and track team calls.'
                  : 'Join students sharing innovations, finding teammates, and unlocking internships.'}
              </p>
            </div>

            {/* Segmented Mode Switcher */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="mb-4 grid grid-cols-2 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800/80"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => switchMode('signin')}
                className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap ${
                  mode === 'signin'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                Create account
              </button>
            </div>

            {/* Google Sign-In */}
            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleLoading || submitting}
              className="flex min-h-[44px] w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {googleLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              ) : (
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              Continue with Google
            </button>

            <div className="my-4 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span>or use student email</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>

            {serverError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            {mode === 'signin' ? (
              <form onSubmit={handleSignIn} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="login-email" className={labelBase}>
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className={inputBase}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className={labelBase}>
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className={`${inputBase} pr-11`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || googleLoading}
                  className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Sign in
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-fullname" className={labelBase}>
                      Full name
                    </label>
                    <input
                      id="reg-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Patel"
                      className={inputBase}
                    />
                    {fieldErrors.fullName && <p className={errBase}>{fieldErrors.fullName}</p>}
                  </div>

                  <div>
                    <label htmlFor="reg-username" className={labelBase}>
                      Unique username
                    </label>
                    <input
                      id="reg-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                      placeholder="aarav_patel"
                      className={`${inputBase} font-mono`}
                    />
                    {fieldErrors.username && <p className={errBase}>{fieldErrors.username}</p>}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-email" className={labelBase}>
                      Email address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="aarav@college.edu"
                      className={inputBase}
                    />
                    {fieldErrors.email && <p className={errBase}>{fieldErrors.email}</p>}
                  </div>

                  <div>
                    <label htmlFor="reg-password" className={labelBase}>
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className={`${inputBase} pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {fieldErrors.password && <p className={errBase}>{fieldErrors.password}</p>}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-number" className={labelBase}>
                      Register number
                    </label>
                    <input
                      id="reg-number"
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
                    <label htmlFor="reg-phone" className={labelBase}>
                      Phone number
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+91 98765 43210"
                      className={inputBase}
                    />
                    {fieldErrors.phoneNumber && (
                      <p className={errBase}>{fieldErrors.phoneNumber}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-college" className={labelBase}>
                    College or university name
                  </label>
                  <input
                    id="reg-college"
                    type="text"
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    placeholder="National Institute of Technology"
                    className={inputBase}
                  />
                  {fieldErrors.collegeName && <p className={errBase}>{fieldErrors.collegeName}</p>}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-department" className={labelBase}>
                      Department
                    </label>
                    <input
                      id="reg-department"
                      list="skillmate-departments"
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Computer Science & Engineering"
                      className={inputBase}
                    />
                    <datalist id="skillmate-departments">
                      {COMMON_DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept} />
                      ))}
                    </datalist>
                    {fieldErrors.department && <p className={errBase}>{fieldErrors.department}</p>}
                  </div>

                  <div>
                    <label htmlFor="reg-year" className={labelBase}>
                      Year of study
                    </label>
                    <select
                      id="reg-year"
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
                    {fieldErrors.yearOfStudy && (
                      <p className={errBase}>{fieldErrors.yearOfStudy}</p>
                    )}
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Your register number, email, and phone number are stored in a private account record visible only to you.
                </p>

                <button
                  type="submit"
                  disabled={submitting || googleLoading}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Create student account
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          <p className="text-center text-xs text-slate-500 dark:text-slate-400 lg:text-left">
            SkillMate — Your Skills. Your Network. Your Opportunities.
          </p>
        </main>
      </div>
    </div>
  );
}
