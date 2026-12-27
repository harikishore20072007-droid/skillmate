import { Database, ShieldCheck, Terminal } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface FirebaseSetupScreenProps {
  reason: 'missing' | 'offline';
}

export function FirebaseSetupScreen({ reason }: FirebaseSetupScreenProps) {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center justify-between">
          <BrandMark />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <Database className="h-6 w-6" />
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {reason === 'missing'
              ? 'Firebase configuration required'
              : 'Unable to reach Firebase Firestore'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {reason === 'missing'
              ? 'SkillMate connects directly to Firebase Authentication, Cloud Firestore, and Firebase Storage. Add your Firebase project configuration before signing in or saving data.'
              : 'The client could not connect to Cloud Firestore. Verify your network connection and confirm that your Firebase project credentials in firebase-applet-config.json are active.'}
          </p>

          <div className="mt-6 space-y-4 border-t border-slate-200 pt-6 dark:border-slate-800">
            <div className="flex gap-3">
              <Terminal className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  1. Add project configuration
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Populate <code className="font-mono text-xs">firebase-applet-config.json</code> with your{' '}
                  <code className="font-mono text-xs">projectId</code>, <code className="font-mono text-xs">apiKey</code>,{' '}
                  <code className="font-mono text-xs">authDomain</code>, and{' '}
                  <code className="font-mono text-xs">firestoreDatabaseId</code>.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-violet-600 dark:text-violet-400" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  2. Enable Auth providers &amp; deploy rules
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Enable Google and Email/Password inside Firebase Console under Authentication, then deploy{' '}
                  <code className="font-mono text-xs">firestore.rules</code> and{' '}
                  <code className="font-mono text-xs">storage.rules</code>.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-8 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            Retry connection
          </button>
        </div>
      </div>
    </div>
  );
}
