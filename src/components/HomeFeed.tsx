import { useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Mail,
  PenSquare,
  Search,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { seedStarterCommunityData } from '../services/skillmateService';
import type { Post, PostType, StudentProfile } from '../types';
import { filterPosts } from '../utils/filters';
import { PostCard } from './PostCard';

interface HomeFeedProps {
  posts: Post[];
  loading: boolean;
  error: string;
  currentUser: StudentProfile;
  followingIds: Set<string>;
  likedPostIds: Set<string>;
  onLikeToggled: (postId: string, nowLiked: boolean) => void;
  onOpenComposer: () => void;
  onSelectAuthor: (authorId: string) => void;
}

const FEED_TABS: Array<{ value: 'all' | 'following' | PostType; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'following', label: 'Following' },
  { value: 'project', label: 'Projects' },
  { value: 'innovation', label: 'Innovations' },
  { value: 'achievement', label: 'Achievements' },
];

export function HomeFeed({
  posts,
  loading,
  error,
  currentUser,
  followingIds,
  likedPostIds,
  onLikeToggled,
  onOpenComposer,
  onSelectAuthor,
}: HomeFeedProps) {
  const { user, resendVerificationEmail, refreshVerificationStatus } = useAuth();
  const [tab, setTab] = useState<'all' | 'following' | PostType>('all');
  const [search, setSearch] = useState('');
  const [seedBusy, setSeedBusy] = useState(false);
  const [seedError, setSeedError] = useState('');
  const [verifyMsg, setVerifyMsg] = useState('');

  const visiblePosts = filterPosts(posts, { tab, search, followingIds });
  const isPasswordUnverified = Boolean(
    user &&
      !user.emailVerified &&
      user.providerData.some((p) => p.providerId === 'password')
  );

  async function handleSeedStarter() {
    if (seedBusy) return;
    setSeedBusy(true);
    setSeedError('');
    try {
      await seedStarterCommunityData(currentUser);
    } catch (err) {
      setSeedError(err instanceof Error ? err.message : 'Unable to load starter showcase.');
    } finally {
      setSeedBusy(false);
    }
  }

  async function handleResend() {
    try {
      await resendVerificationEmail();
      setVerifyMsg('Verification link sent to your inbox.');
    } catch {
      setVerifyMsg('Please wait a moment before requesting another email.');
    }
  }

  async function handleCheckVerified() {
    const ok = await refreshVerificationStatus();
    setVerifyMsg(ok ? 'Email verified.' : 'Still awaiting verification.');
  }

  return (
    <div className="space-y-5">
      {/* Verification Reminder for Email/Password accounts */}
      {isPasswordUnverified && (
        <div className="flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-sm sm:flex-row sm:items-center sm:justify-between dark:border-blue-900/60 dark:bg-blue-950/30">
          <div className="flex items-start gap-2.5">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                Verify your student email
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {verifyMsg || `We sent a link to ${user?.email}. Confirm it to keep your account verified.`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResend}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-900/50"
            >
              Resend
            </button>
            <button
              type="button"
              onClick={handleCheckVerified}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              I verified
            </button>
          </div>
        </div>
      )}

      {/* Composer Prompt */}
      <button
        type="button"
        onClick={onOpenComposer}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Share a project, innovation, or achievement
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Show what you are building across SkillMate
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white">
          <PenSquare className="h-3.5 w-3.5" />
          New post
        </span>
      </button>

      {/* Filter Bar & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter feed"
          className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800/80"
        >
          {FEED_TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              onClick={() => setTab(item.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === item.value
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-52">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search posts..."
            aria-label="Search feed posts"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* States */}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((key) => (
            <div
              key={key}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-800" />
                <div className="space-y-2">
                  <div className="h-3.5 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-2.5 w-48 rounded bg-slate-100 dark:bg-slate-800/70" />
                </div>
              </div>
              <div className="mt-4 h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-2 h-3 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
              <div className="mt-4 aspect-[4/3] w-full rounded-xl bg-slate-100 dark:bg-slate-800/60" />
            </div>
          ))}
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            {posts.length === 0 ? 'Your campus feed is ready' : 'No matching posts found'}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {posts.length === 0
              ? 'Publish your first project or achievement, or populate a starter showcase in Firestore to explore how SkillMate looks in action.'
              : 'Try clearing your search or switching feed filters.'}
          </p>

          {seedError && (
            <p className="mt-3 text-xs text-red-600 dark:text-red-400">{seedError}</p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenComposer}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <PenSquare className="h-4 w-4" />
              Publish first post
            </button>
            {posts.length === 0 && (
              <button
                type="button"
                onClick={handleSeedStarter}
                disabled={seedBusy}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {seedBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                )}
                Add starter showcase
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
              isLiked={likedPostIds.has(post.id)}
              onLikeToggled={onLikeToggled}
              onSelectAuthor={onSelectAuthor}
            />
          ))}
        </div>
      )}
    </div>
  );
}
