import { Ban, LogOut } from 'lucide-react';
import { BrandMark } from '../BrandMark';

interface SuspendedAccountScreenProps {
  reason?: string;
  onSignOut: () => Promise<void>;
}

export function SuspendedAccountScreen({
  reason,
  onSignOut,
}: SuspendedAccountScreenProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-5 py-12 dark:bg-[#0B1120]">
      <div className="mb-8">
        <BrandMark />
      </div>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
          <Ban className="h-6 w-6" />
        </div>
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Account suspended
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Your SkillMate account has been temporarily suspended by an administrator and cannot publish posts, comments, or team calls.
        </p>
        {reason && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">Reason: </span>
            {reason}
          </div>
        )}

        <button
          type="button"
          onClick={() => onSignOut()}
          className="mt-6 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );
}
