import { useEffect, useState } from 'react';
import {
  Briefcase,
  Compass,
  Home,
  Loader2,
  LogOut,
  Moon,
  PenSquare,
  Sun,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { AdminAccessDenied } from './components/admin/AdminAccessDenied';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLoginScreen } from './components/admin/AdminLoginScreen';
import { SuspendedAccountScreen } from './components/admin/SuspendedAccountScreen';
import { AuthScreen } from './components/AuthScreen';
import { Avatar } from './components/Avatar';
import { BrandMark } from './components/BrandMark';
import { CompleteProfileScreen } from './components/CompleteProfileScreen';
import { CreatePostModal } from './components/CreatePostModal';
import { DiscoverView } from './components/DiscoverView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseSetupScreen } from './components/FirebaseSetupScreen';
import { HomeFeed } from './components/HomeFeed';
import { OpportunitiesView } from './components/OpportunitiesView';
import { ProfileView } from './components/ProfileView';
import { RightSidebar } from './components/RightSidebar';
import { TeammatesView } from './components/TeammatesView';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { isFirebaseConfigured } from './lib/firebase';
import {
  checkUserLikedPosts,
  subscribeFollowing,
  subscribeOpportunities,
  subscribePosts,
  subscribePublicStudents,
  subscribeSavedOpportunities,
  subscribeTeammateCalls,
} from './services/skillmateService';
import type {
  NavSection,
  Opportunity,
  Post,
  StudentProfile,
  TeammateCall,
} from './types';
import { buildAdminPath, parseAppRoute } from './utils/router';

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'teammates', label: 'Teammates', icon: Users },
  { id: 'opportunities', label: 'Opportunities', icon: Briefcase },
  { id: 'profile', label: 'Profile', icon: UserIcon },
];

function WorkspaceShell() {
  const {
    user,
    profile,
    privateInfo,
    adminRecord,
    isAdmin,
    adminLoading,
    authReady,
    profileLoading,
    needsProfileCompletion,
    firebaseOffline,
    logout,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const route = parseAppRoute(pathname);

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  function navigateTo(nextPath: string, replace = false) {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({}, '', nextPath);
      } else {
        window.history.pushState({}, '', nextPath);
      }
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  // Keep browser URL synced when redirecting between /admin and /admin/login
  useEffect(() => {
    if (!authReady || (user && adminLoading)) return;
    if (route.kind === 'admin' && !user) {
      window.history.replaceState({}, '', '/admin/login');
      setPathname('/admin/login');
    } else if (route.kind === 'admin_login' && user && isAdmin && adminRecord) {
      window.history.replaceState({}, '', '/admin');
      setPathname('/admin');
    }
  }, [authReady, adminLoading, user, isAdmin, adminRecord, route.kind]);

  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [selectedProfileUid, setSelectedProfileUid] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);

  // Real-time Firestore state (student workspace only)
  const [posts, setPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState('');

  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(true);

  const [calls, setCalls] = useState<TeammateCall[]>([]);
  const [callsLoading, setCallsLoading] = useState(true);

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [opportunitiesLoading, setOpportunitiesLoading] = useState(true);

  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [savedOpportunityIds, setSavedOpportunityIds] = useState<Set<string>>(new Set());
  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(new Set());

  const isSuspended = profile?.accountStatus === 'suspended';
  const uid = route.kind === 'student' && !isSuspended ? (profile?.uid ?? null) : null;

  useEffect(() => {
    if (!authReady || !uid) return;

    const unsubPosts = subscribePosts(
      (nextPosts) => {
        setPosts(nextPosts);
        setPostsLoading(false);
        setPostsError('');
        checkUserLikedPosts(uid, nextPosts.map((p) => p.id)).then(setLikedPostIds);
      },
      (err) => {
        setPostsLoading(false);
        setPostsError(err.message);
      }
    );

    const unsubStudents = subscribePublicStudents((next) => {
      setStudents(next);
      setStudentsLoading(false);
    });

    const unsubCalls = subscribeTeammateCalls((next) => {
      setCalls(next);
      setCallsLoading(false);
    });

    const unsubOpps = subscribeOpportunities((next) => {
      setOpportunities(next);
      setOpportunitiesLoading(false);
    });

    const unsubFollowing = subscribeFollowing(uid, setFollowingIds);
    const unsubSaved = subscribeSavedOpportunities(uid, setSavedOpportunityIds);

    return () => {
      unsubPosts();
      unsubStudents();
      unsubCalls();
      unsubOpps();
      unsubFollowing();
      unsubSaved();
    };
  }, [authReady, uid]);

  if (!isFirebaseConfigured) {
    return <FirebaseSetupScreen reason="missing" />;
  }

  if (firebaseOffline) {
    return <FirebaseSetupScreen reason="offline" />;
  }

  // Protected Admin Login & Admin Console Routes
  if (route.kind === 'admin_login' || route.kind === 'admin') {
    if (!authReady || (user && adminLoading)) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600 dark:bg-[#0B1120] dark:text-slate-300">
          <BrandMark />
          <div className="flex items-center gap-2 text-xs">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            Verifying administrator access...
          </div>
        </div>
      );
    }

    if (route.kind === 'admin_login') {
      if (user && isAdmin && adminRecord) {
        return (
          <AdminDashboard
            admin={adminRecord}
            section="overview"
            onSelectSection={(next) => navigateTo(buildAdminPath(next))}
            onReturnToApp={() => navigateTo('/')}
            onSignOut={async () => {
              await logout();
              navigateTo('/admin/login', true);
            }}
          />
        );
      }
      return (
        <AdminLoginScreen
          onSuccess={() => navigateTo('/admin', true)}
          onBackToStudent={() => navigateTo('/')}
        />
      );
    }

    if (!user) {
      return (
        <AdminLoginScreen
          onSuccess={() => navigateTo('/admin', true)}
          onBackToStudent={() => navigateTo('/')}
        />
      );
    }

    if (!isAdmin || !adminRecord) {
      return (
        <AdminAccessDenied
          email={user.email}
          onReturnHome={() => navigateTo('/')}
          onSignOut={async () => {
            await logout();
            navigateTo('/admin/login', true);
          }}
        />
      );
    }

    return (
      <AdminDashboard
        admin={adminRecord}
        section={route.section}
        onSelectSection={(next) => navigateTo(buildAdminPath(next))}
        onReturnToApp={() => navigateTo('/')}
        onSignOut={async () => {
          await logout();
          navigateTo('/admin/login', true);
        }}
      />
    );
  }

  if (!authReady || (user && profileLoading)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600 dark:bg-[#0B1120] dark:text-slate-300">
        <BrandMark />
        <div className="flex items-center gap-2 text-xs">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          Loading your campus network...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (needsProfileCompletion || !profile) {
    return <CompleteProfileScreen />;
  }

  if (isSuspended) {
    return <SuspendedAccountScreen reason={profile.suspendedReason} onSignOut={logout} />;
  }

  function handleNavigate(section: NavSection) {
    setActiveNav(section);
    setSelectedProfileUid(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectStudent(targetUid: string) {
    setSelectedProfileUid(targetUid);
    setActiveNav('profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLikeToggled(postId: string, nowLiked: boolean) {
    setLikedPostIds((prev) => {
      const next = new Set(prev);
      if (nowLiked) next.add(postId);
      else next.delete(postId);
      return next;
    });
  }

  const viewedProfile =
    selectedProfileUid && selectedProfileUid !== profile.uid
      ? students.find((s) => s.uid === selectedProfileUid) ?? profile
      : profile;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Compact Mobile Top Bar (52px) */}
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-950/90">
        <button
          type="button"
          onClick={() => handleNavigate('home')}
          aria-label="SkillMate Home"
        >
          <BrandMark />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            aria-label="Create new post"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white"
          >
            <PenSquare className="h-3.5 w-3.5" />
            Post
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main 3-Column Desktop Layout */}
      <div className="mx-auto flex max-w-[1360px] gap-6 px-4 pb-24 pt-5 lg:px-6 lg:pb-12 lg:pt-6">
        {/* Left Navigation Sidebar (Desktop) */}
        <aside className="hidden w-[240px] shrink-0 lg:block">
          <div className="sticky top-6 flex h-[calc(100vh-3rem)] flex-col justify-between">
            <div className="space-y-6">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="px-2 text-left"
              >
                <BrandMark />
              </button>

              <nav aria-label="Main navigation" className="space-y-1">
                {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                  const active = activeNav === id && !(id === 'profile' && selectedProfileUid && selectedProfileUid !== profile.uid);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleNavigate(id)}
                      className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
                          : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                      }`}
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      {label}
                    </button>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                <PenSquare className="h-4 w-4" />
                Share post
              </button>
            </div>

            {/* Account Footer */}
            <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleNavigate('profile')}
                className="flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-slate-200/60 dark:hover:bg-slate-800/70"
              >
                <Avatar name={profile.fullName} src={profile.avatarUrl} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {profile.fullName}
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    @{profile.username}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-1 px-1">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                  {theme === 'light' ? 'Dark mode' : 'Light mode'}
                </button>
                <button
                  type="button"
                  onClick={() => logout()}
                  aria-label="Sign out"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Center Main Content */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-[680px]">
            {activeNav === 'home' && (
              <HomeFeed
                posts={posts}
                loading={postsLoading}
                error={postsError}
                currentUser={profile}
                followingIds={followingIds}
                likedPostIds={likedPostIds}
                onLikeToggled={handleLikeToggled}
                onOpenComposer={() => setComposerOpen(true)}
                onSelectAuthor={handleSelectStudent}
              />
            )}

            {activeNav === 'discover' && (
              <DiscoverView
                students={students}
                loading={studentsLoading}
                currentUser={profile}
                followingIds={followingIds}
                onSelectStudent={handleSelectStudent}
              />
            )}

            {activeNav === 'teammates' && (
              <TeammatesView
                calls={calls}
                loading={callsLoading}
                currentUser={profile}
              />
            )}

            {activeNav === 'opportunities' && (
              <OpportunitiesView
                opportunities={opportunities}
                loading={opportunitiesLoading}
                currentUser={profile}
                savedIds={savedOpportunityIds}
              />
            )}

            {activeNav === 'profile' && (
              <ProfileView
                profile={viewedProfile}
                currentUser={profile}
                privateInfo={viewedProfile.uid === profile.uid ? privateInfo : null}
                posts={posts}
                followingIds={followingIds}
                likedPostIds={likedPostIds}
                onLikeToggled={handleLikeToggled}
                onBack={
                  viewedProfile.uid !== profile.uid
                    ? () => handleNavigate('discover')
                    : undefined
                }
                onSelectAuthor={handleSelectStudent}
              />
            )}
          </div>
        </main>

        {/* Right Sidebar (Desktop xl+) */}
        <RightSidebar
          currentUser={profile}
          students={students}
          opportunities={opportunities}
          followingIds={followingIds}
          onNavigate={handleNavigate}
          onSelectStudent={handleSelectStudent}
        />
      </div>

      {/* Fixed Mobile Bottom Navigation Bar (64px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 items-center border-t border-slate-200 bg-white/95 pb-safe backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-950/95"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeNav === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNavigate(id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
                active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-semibold tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Post Composer Modal */}
      <CreatePostModal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        author={profile}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <WorkspaceShell />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
