import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  Camera,
  ExternalLink,
  Flag,
  Loader2,
  Lock,
  LogOut,
  Moon,
  Pencil,
  Sun,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import {
  toggleFollowStudent,
  updateStudentProfile,
  uploadImageAsset,
} from '../services/skillmateService';
import {
  COMMON_DEPARTMENTS,
  YEAR_OF_STUDY_OPTIONS,
  type Post,
  type StudentPrivateInfo,
  type StudentProfile,
  type YearOfStudy,
} from '../types';
import { isValidOptionalUrl, MAX_LENGTHS, parseSkills } from '../utils/validation';
import { Avatar } from './Avatar';
import { PostCard } from './PostCard';
import { ReportModal } from './ReportModal';

interface ProfileViewProps {
  profile: StudentProfile;
  currentUser: StudentProfile;
  privateInfo: StudentPrivateInfo | null;
  posts: Post[];
  followingIds: Set<string>;
  likedPostIds: Set<string>;
  onLikeToggled: (postId: string, nowLiked: boolean) => void;
  onBack?: () => void;
  onSelectAuthor: (uid: string) => void;
}

export function ProfileView({
  profile,
  currentUser,
  privateInfo,
  posts,
  followingIds,
  likedPostIds,
  onLikeToggled,
  onBack,
  onSelectAuthor,
}: ProfileViewProps) {
  const { refreshOwnProfile, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const isOwn = profile.uid === currentUser.uid;
  const isFollowing = followingIds.has(profile.uid);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [fullName, setFullName] = useState(profile.fullName);
  const [headline, setHeadline] = useState(profile.headline);
  const [bio, setBio] = useState(profile.bio);
  const [collegeName, setCollegeName] = useState(profile.collegeName);
  const [department, setDepartment] = useState(profile.department);
  const [yearOfStudy, setYearOfStudy] = useState<YearOfStudy>(profile.yearOfStudy);
  const [skillsInput, setSkillsInput] = useState(profile.skills.join(', '));
  const [githubUrl, setGithubUrl] = useState(profile.githubUrl ?? '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedinUrl ?? '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile.portfolioUrl ?? '');
  const [openToCollaborate, setOpenToCollaborate] = useState(profile.openToCollaborate);
  const [phoneNumber, setPhoneNumber] = useState(privateInfo?.phoneNumber ?? '');

  const avatarInputRef = useRef<HTMLInputElement>(null);

  const authoredPosts = posts.filter((p) => p.authorId === profile.uid);

  function openEditor() {
    setFullName(profile.fullName);
    setHeadline(profile.headline);
    setBio(profile.bio);
    setCollegeName(profile.collegeName);
    setDepartment(profile.department);
    setYearOfStudy(profile.yearOfStudy);
    setSkillsInput(profile.skills.join(', '));
    setGithubUrl(profile.githubUrl ?? '');
    setLinkedinUrl(profile.linkedinUrl ?? '');
    setPortfolioUrl(profile.portfolioUrl ?? '');
    setOpenToCollaborate(profile.openToCollaborate);
    setPhoneNumber(privateInfo?.phoneNumber ?? '');
    setErrorMsg('');
    setFeedback('');
    setEditing(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setFeedback('');

    if (fullName.trim().length < 2) {
      setErrorMsg('Full name must be at least 2 characters.');
      return;
    }
    if (!isValidOptionalUrl(githubUrl) || !isValidOptionalUrl(linkedinUrl) || !isValidOptionalUrl(portfolioUrl)) {
      setErrorMsg('Profile links must start with https:// or http://.');
      return;
    }

    setSaving(true);
    try {
      await updateStudentProfile(
        currentUser.uid,
        {
          fullName,
          headline,
          bio,
          collegeName,
          department,
          yearOfStudy,
          skills: parseSkills(skillsInput, MAX_LENGTHS.profileSkills),
          githubUrl,
          linkedinUrl,
          portfolioUrl,
          openToCollaborate,
        },
        phoneNumber.trim() && phoneNumber.trim() !== privateInfo?.phoneNumber
          ? { phoneNumber: phoneNumber.trim() }
          : undefined
      );
      await refreshOwnProfile();
      setEditing(false);
      setFeedback('Profile updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !isOwn) return;
    setErrorMsg('');
    setAvatarBusy(true);
    try {
      const url = await uploadImageAsset('avatars', currentUser.uid, file);
      await updateStudentProfile(currentUser.uid, { avatarUrl: url });
      await refreshOwnProfile();
      setFeedback('Avatar updated.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Could not upload avatar: ${err.message}`
          : 'Could not upload avatar.'
      );
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleFollowToggle() {
    if (followBusy || isOwn) return;
    setFollowBusy(true);
    try {
      await toggleFollowStudent(currentUser.uid, profile.uid, isFollowing);
    } finally {
      setFollowBusy(false);
    }
  }

  const inputBase =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

  return (
    <div className="space-y-5">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
      )}

      {/* Profile Header Card */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="h-24 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 sm:h-28" />

        <div className="px-6 pb-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <div className="relative">
              <Avatar
                name={profile.fullName}
                src={profile.avatarUrl}
                size="xl"
                className="ring-4 ring-white dark:ring-slate-900"
              />
              {isOwn && (
                <>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={avatarBusy}
                    aria-label="Upload profile photo"
                    className="absolute bottom-0 right-0 inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {avatarBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" />
                    )}
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3">
              {isOwn ? (
                <>
                  <button
                    type="button"
                    onClick={openEditor}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit profile
                  </button>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                    {theme === 'light' ? 'Dark' : 'Light'}
                  </button>
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleFollowToggle}
                    disabled={followBusy}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors ${
                      isFollowing
                        ? 'border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {followBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : isFollowing ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" />
                        Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" />
                        Follow
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    aria-label={`Report profile ${profile.fullName}`}
                    title="Report student profile"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Report
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-4">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {profile.fullName}
            </h1>
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
              @{profile.username}
              {profile.openToCollaborate ? ' · Open to collaborate' : ''}
            </p>
            {profile.headline && (
              <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                {profile.headline}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {profile.collegeName} · {profile.department} · {profile.yearOfStudy}
            </p>

            {profile.bio && (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {profile.bio}
              </p>
            )}

            {profile.skills.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Skills
                </h2>
                <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                  {profile.skills.join(' · ')}
                </p>
              </div>
            )}

            {(profile.githubUrl || profile.linkedinUrl || profile.portfolioUrl) && (
              <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold">
                {profile.githubUrl && (
                  <a
                    href={profile.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
                  >
                    GitHub
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {profile.linkedinUrl && (
                  <a
                    href={profile.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
                  >
                    LinkedIn
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {profile.portfolioUrl && (
                  <a
                    href={profile.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-violet-600 hover:underline dark:text-violet-400"
                  >
                    Portfolio
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            <div className="mt-5 flex items-center gap-6 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
              <div className="tabular-nums">
                <span className="font-display font-bold text-slate-900 dark:text-slate-100">
                  {profile.postsCount}
                </span>{' '}
                <span className="text-slate-500 dark:text-slate-400">posts</span>
              </div>
              <div className="tabular-nums">
                <span className="font-display font-bold text-slate-900 dark:text-slate-100">
                  {profile.followersCount}
                </span>{' '}
                <span className="text-slate-500 dark:text-slate-400">followers</span>
              </div>
              <div className="tabular-nums">
                <span className="font-display font-bold text-slate-900 dark:text-slate-100">
                  {profile.followingCount}
                </span>{' '}
                <span className="text-slate-500 dark:text-slate-400">following</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {feedback && (
        <p className="rounded-xl bg-blue-50 px-4 py-2 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
          {feedback}
        </p>
      )}
      {errorMsg && (
        <p className="rounded-xl bg-red-50 px-4 py-2 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </p>
      )}

      {/* Owner-only Private Account Details */}
      {isOwn && privateInfo && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <Lock className="h-3.5 w-3.5 text-slate-500" />
            Private account information (visible only to you)
          </div>
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Register number</dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                {privateInfo.registerNumber}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Email</dt>
              <dd className="mt-0.5 truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                {privateInfo.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Phone</dt>
              <dd className="mt-0.5 font-mono text-xs font-medium text-slate-900 dark:text-slate-100">
                {privateInfo.phoneNumber}
              </dd>
            </div>
          </dl>
        </section>
      )}

      {/* Inline Editor */}
      {isOwn && editing && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Edit student profile
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ed-name" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Full name
              </label>
              <input id="ed-name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputBase} />
            </div>
            <div>
              <label htmlFor="ed-phone" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Phone number (private)
              </label>
              <input id="ed-phone" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className={inputBase} />
            </div>
          </div>

          <div>
            <label htmlFor="ed-headline" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Headline
            </label>
            <input
              id="ed-headline"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              maxLength={MAX_LENGTHS.headline}
              className={inputBase}
            />
          </div>

          <div>
            <label htmlFor="ed-bio" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Bio
            </label>
            <textarea
              id="ed-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={MAX_LENGTHS.bio}
              className={inputBase}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="ed-college" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                College
              </label>
              <input id="ed-college" value={collegeName} onChange={(e) => setCollegeName(e.target.value)} className={inputBase} />
            </div>
            <div>
              <label htmlFor="ed-dept" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Department
              </label>
              <input id="ed-dept" list="ed-depts" value={department} onChange={(e) => setDepartment(e.target.value)} className={inputBase} />
              <datalist id="ed-depts">
                {COMMON_DEPARTMENTS.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="ed-year" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Year
              </label>
              <select id="ed-year" value={yearOfStudy} onChange={(e) => setYearOfStudy(e.target.value as YearOfStudy)} className={inputBase}>
                {YEAR_OF_STUDY_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ed-skills" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Skills (comma-separated, up to 15)
            </label>
            <input
              id="ed-skills"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="React, TypeScript, Python, Robotics"
              className={inputBase}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="ed-gh" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                GitHub URL
              </label>
              <input id="ed-gh" type="url" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} className={inputBase} />
            </div>
            <div>
              <label htmlFor="ed-li" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                LinkedIn URL
              </label>
              <input id="ed-li" type="url" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} className={inputBase} />
            </div>
            <div>
              <label htmlFor="ed-pf" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Portfolio URL
              </label>
              <input id="ed-pf" type="url" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} className={inputBase} />
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={openToCollaborate}
              onChange={(e) => setOpenToCollaborate(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            Show as open to collaborate on teams &amp; hackathons
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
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
              Save changes
            </button>
          </div>
        </form>
      )}

      {/* Authored Posts */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
          Posts by {isOwn ? 'you' : profile.fullName}
        </h2>
        {authoredPosts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            No posts published yet.
          </div>
        ) : (
          authoredPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
              isLiked={likedPostIds.has(post.id)}
              onLikeToggled={onLikeToggled}
              onSelectAuthor={onSelectAuthor}
            />
          ))
        )}
      </section>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        reporter={currentUser}
        targetType="student"
        targetId={profile.uid}
        targetTitle={`${profile.fullName} (@${profile.username})`}
        targetAuthorId={profile.uid}
      />
    </div>
  );
}
