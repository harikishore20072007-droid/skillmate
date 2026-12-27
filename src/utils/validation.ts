import {
  YEAR_OF_STUDY_OPTIONS,
  type OpportunityMode,
  type OpportunityType,
  type PostType,
  type ProfileCompletionInput,
  type RegistrationFormInput,
  type FirestoreTimestampLike,
} from '../types';

/**
 * Validation constants mirrored verbatim from firebase-blueprint.json
 * and firestore.rules for strict client/server synchronicity.
 */
export const MAX_LENGTHS = {
  fullName: 80,
  username: 30,
  email: 160,
  phoneNumber: 24,
  registerNumber: 40,
  collegeName: 120,
  department: 80,
  headline: 120,
  bio: 400,
  skillItem: 32,
  profileSkills: 15,
  postTitle: 120,
  postContent: 2000,
  postSkills: 8,
  commentText: 600,
  callTitle: 120,
  eventOrProject: 100,
  callDescription: 1200,
  applicationMessage: 600,
  opportunityTitle: 120,
  organization: 100,
  location: 100,
  opportunityDescription: 1200,
  url: 240,
  applyUrl: 300,
  deadline: 30,
  reportDetails: 500,
  resolutionNote: 400,
  suspendedReason: 300,
} as const;

export const PATTERNS = {
  username: /^[a-z0-9_]+$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  phoneNumber: /^[+0-9()\s\-]+$/,
  registerNumber: /^[A-Za-z0-9\-/]+$/,
} as const;

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, MAX_LENGTHS.username);
}

export function parseSkills(raw: string, maxItems: number = MAX_LENGTHS.profileSkills): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const piece of raw.split(',')) {
    const cleaned = piece.trim().slice(0, MAX_LENGTHS.skillItem);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= maxItems) break;
  }
  return result;
}

export function isValidOptionalUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export type FieldErrors<T extends string = string> = Partial<Record<T, string>>;

export function validateRegistration(
  input: RegistrationFormInput
): FieldErrors<keyof RegistrationFormInput> {
  const errors: FieldErrors<keyof RegistrationFormInput> = {};

  const fullName = input.fullName.trim();
  if (fullName.length < 2 || fullName.length > MAX_LENGTHS.fullName) {
    errors.fullName = 'Enter your full name (2–80 characters).';
  }

  const username = input.username.trim().toLowerCase().replace(/^@+/, '');
  if (username.length < 3 || username.length > MAX_LENGTHS.username) {
    errors.username = 'Username must be 3–30 characters.';
  } else if (!PATTERNS.username.test(username)) {
    errors.username = 'Use only lowercase letters, numbers, and underscores.';
  }

  const email = input.email.trim();
  if (!email || email.length > MAX_LENGTHS.email || !PATTERNS.email.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (input.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  } else if (input.password.length > 128) {
    errors.password = 'Password is too long.';
  }

  const registerNumber = input.registerNumber.trim();
  if (registerNumber.length < 3 || registerNumber.length > MAX_LENGTHS.registerNumber) {
    errors.registerNumber = 'Enter your register number (3–40 characters).';
  } else if (!PATTERNS.registerNumber.test(registerNumber)) {
    errors.registerNumber = 'Use only letters, numbers, hyphens, or slashes.';
  }

  const collegeName = input.collegeName.trim();
  if (collegeName.length < 2 || collegeName.length > MAX_LENGTHS.collegeName) {
    errors.collegeName = 'Enter your college or university name.';
  }

  const department = input.department.trim();
  if (department.length < 2 || department.length > MAX_LENGTHS.department) {
    errors.department = 'Enter or select your department.';
  }

  if (!YEAR_OF_STUDY_OPTIONS.includes(input.yearOfStudy as (typeof YEAR_OF_STUDY_OPTIONS)[number])) {
    errors.yearOfStudy = 'Select your current year of study.';
  }

  const phoneNumber = input.phoneNumber.trim();
  const digitsOnly = phoneNumber.replace(/\D/g, '');
  if (
    phoneNumber.length < 7 ||
    phoneNumber.length > MAX_LENGTHS.phoneNumber ||
    !PATTERNS.phoneNumber.test(phoneNumber) ||
    digitsOnly.length < 7
  ) {
    errors.phoneNumber = 'Enter a valid phone number (7–24 characters).';
  }

  return errors;
}

export function validateProfileCompletion(
  input: ProfileCompletionInput
): FieldErrors<keyof ProfileCompletionInput> {
  const errors: FieldErrors<keyof ProfileCompletionInput> = {};

  if (input.fullName.trim().length < 2 || input.fullName.trim().length > MAX_LENGTHS.fullName) {
    errors.fullName = 'Enter your full name (2–80 characters).';
  }

  const username = input.username.trim().toLowerCase().replace(/^@+/, '');
  if (username.length < 3 || username.length > MAX_LENGTHS.username) {
    errors.username = 'Username must be 3–30 characters.';
  } else if (!PATTERNS.username.test(username)) {
    errors.username = 'Use only lowercase letters, numbers, and underscores.';
  }

  const reg = input.registerNumber.trim();
  if (reg.length < 3 || reg.length > MAX_LENGTHS.registerNumber || !PATTERNS.registerNumber.test(reg)) {
    errors.registerNumber = 'Enter a valid register number.';
  }

  if (input.collegeName.trim().length < 2 || input.collegeName.trim().length > MAX_LENGTHS.collegeName) {
    errors.collegeName = 'Enter your college or university name.';
  }

  if (input.department.trim().length < 2 || input.department.trim().length > MAX_LENGTHS.department) {
    errors.department = 'Enter your department.';
  }

  if (!YEAR_OF_STUDY_OPTIONS.includes(input.yearOfStudy as (typeof YEAR_OF_STUDY_OPTIONS)[number])) {
    errors.yearOfStudy = 'Select your year of study.';
  }

  const phone = input.phoneNumber.trim();
  const digitsOnly = phone.replace(/\D/g, '');
  if (phone.length < 7 || phone.length > MAX_LENGTHS.phoneNumber || !PATTERNS.phoneNumber.test(phone) || digitsOnly.length < 7) {
    errors.phoneNumber = 'Enter a valid phone number.';
  }

  return errors;
}

export function validatePostInput(input: {
  title: string;
  content: string;
  postType: PostType;
  repoUrl?: string;
  demoUrl?: string;
}): FieldErrors<'title' | 'content' | 'repoUrl' | 'demoUrl'> {
  const errors: FieldErrors<'title' | 'content' | 'repoUrl' | 'demoUrl'> = {};
  const title = input.title.trim();
  const content = input.content.trim();

  if (title.length < 3 || title.length > MAX_LENGTHS.postTitle) {
    errors.title = 'Add a concise title (3–120 characters).';
  }
  if (content.length < 10 || content.length > MAX_LENGTHS.postContent) {
    errors.content = 'Write at least 10 characters describing your work.';
  }
  if (input.repoUrl && !isValidOptionalUrl(input.repoUrl)) {
    errors.repoUrl = 'Repository URL must start with https:// or http://.';
  }
  if (input.demoUrl && !isValidOptionalUrl(input.demoUrl)) {
    errors.demoUrl = 'Demo URL must start with https:// or http://.';
  }
  return errors;
}

export function validateTeammateCallInput(input: {
  title: string;
  eventOrProject: string;
  description: string;
  teamSize: number;
  neededSkills: string[];
}): FieldErrors<'title' | 'eventOrProject' | 'description' | 'teamSize' | 'neededSkills'> {
  const errors: FieldErrors<'title' | 'eventOrProject' | 'description' | 'teamSize' | 'neededSkills'> = {};
  if (input.title.trim().length < 3 || input.title.trim().length > MAX_LENGTHS.callTitle) {
    errors.title = 'Add a clear team call title (3–120 characters).';
  }
  if (input.eventOrProject.trim().length < 2 || input.eventOrProject.trim().length > MAX_LENGTHS.eventOrProject) {
    errors.eventOrProject = 'Specify the hackathon or project name.';
  }
  if (input.description.trim().length < 10 || input.description.trim().length > MAX_LENGTHS.callDescription) {
    errors.description = 'Describe roles and goals (at least 10 characters).';
  }
  if (!Number.isFinite(input.teamSize) || input.teamSize < 2 || input.teamSize > 12) {
    errors.teamSize = 'Team size must be between 2 and 12.';
  }
  if (input.neededSkills.length === 0) {
    errors.neededSkills = 'Add at least one skill you are looking for.';
  }
  return errors;
}

export function validateOpportunityInput(input: {
  title: string;
  organization: string;
  type: OpportunityType;
  mode: OpportunityMode;
  location: string;
  deadline: string;
  applyUrl: string;
  description: string;
}): FieldErrors<'title' | 'organization' | 'applyUrl' | 'description' | 'location'> {
  const errors: FieldErrors<'title' | 'organization' | 'applyUrl' | 'description' | 'location'> = {};
  if (input.title.trim().length < 3 || input.title.trim().length > MAX_LENGTHS.opportunityTitle) {
    errors.title = 'Enter a title (3–120 characters).';
  }
  if (input.organization.trim().length < 2 || input.organization.trim().length > MAX_LENGTHS.organization) {
    errors.organization = 'Enter the hosting organization or college.';
  }
  if (input.description.trim().length < 10 || input.description.trim().length > MAX_LENGTHS.opportunityDescription) {
    errors.description = 'Provide details (at least 10 characters).';
  }
  if (input.applyUrl.trim() && !isValidOptionalUrl(input.applyUrl)) {
    errors.applyUrl = 'Link must start with https:// or http://.';
  }
  if (input.location.trim().length > MAX_LENGTHS.location) {
    errors.location = 'Location is too long.';
  }
  return errors;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function toMillis(ts: FirestoreTimestampLike): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts.toDate === 'function') return ts.toDate().getTime();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  return 0;
}

export function formatRelativeTime(ts: FirestoreTimestampLike, nowMs: number = Date.now()): string {
  const timeMs = toMillis(ts);
  if (!timeMs) return 'Just now';
  const diffSec = Math.max(0, Math.floor((nowMs - timeMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timeMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatPostTypeLabel(type: PostType): string {
  switch (type) {
    case 'project':
      return 'Project';
    case 'innovation':
      return 'Innovation';
    case 'achievement':
      return 'Achievement';
    default:
      return 'Update';
  }
}

export function formatOpportunityTypeLabel(type: OpportunityType): string {
  switch (type) {
    case 'internship':
      return 'Internship';
    case 'hackathon':
      return 'Hackathon';
    case 'workshop':
      return 'Workshop';
    case 'fellowship':
      return 'Fellowship';
    case 'competition':
      return 'Competition';
  }
}

export function validateReportInput(input: {
  reason: string;
  details: string;
}): FieldErrors<'reason' | 'details'> {
  const errors: FieldErrors<'reason' | 'details'> = {};
  const allowed = ['spam', 'harassment', 'inappropriate', 'misinformation', 'impersonation', 'other'];
  if (!allowed.includes(input.reason)) {
    errors.reason = 'Select a reason for this report.';
  }
  if (input.details.trim().length > MAX_LENGTHS.reportDetails) {
    errors.details = `Keep details under ${MAX_LENGTHS.reportDetails} characters.`;
  }
  return errors;
}

export function formatModerationActionLabel(action: string): string {
  switch (action) {
    case 'suspend_student':
      return 'Suspended student';
    case 'reactivate_student':
      return 'Reactivated student';
    case 'delete_post':
      return 'Removed post';
    case 'review_report':
      return 'Marked report reviewed';
    case 'resolve_report':
      return 'Resolved report';
    case 'dismiss_report':
      return 'Dismissed report';
    case 'create_opportunity':
      return 'Added opportunity';
    case 'update_opportunity':
      return 'Updated opportunity';
    case 'delete_opportunity':
      return 'Deleted opportunity';
    default:
      return action;
  }
}

export function hasFieldErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}
