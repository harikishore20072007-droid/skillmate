import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';
import { BrandMark } from '../BrandMark';

interface AdminAccessDeniedProps {
  email?: string | null;
  onReturnHome: () => void;
  onSignOut: () => Promise<void>;
}

export function AdminAccessDenied({
  email,
  onReturnHome,
  onSignOut,
}: AdminAccessDeniedProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-5 py-12 dark:bg-[#0B1120]">
      <div className="mb-8">
        <BrandMark />
      </div>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Access denied
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {email
            ? `Your account (${email}) does not have administrator permissions for SkillMate.`
            : 'Administrator permissions are required to view this page.'}
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onReturnHome}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to SkillMate
          </button>
          <button
            type="button"
            onClick={() => onSignOut()}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
