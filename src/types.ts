export type YearOfStudy =
  | '1st Year'
  | '2nd Year'
  | '3rd Year'
  | '4th Year'
  | '5th Year'
  | 'Postgraduate'
  | 'PhD';

export const YEAR_OF_STUDY_OPTIONS: YearOfStudy[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  '5th Year',
  'Postgraduate',
  'PhD',
];

export type PostType = 'project' | 'innovation' | 'achievement' | 'update';

export type OpportunityType =
  | 'internship'
  | 'hackathon'
  | 'workshop'
  | 'fellowship'
  | 'competition';

export type OpportunityMode = 'remote' | 'onsite' | 'hybrid';

export type NavSection = 'home' | 'discover' | 'teammates' | 'opportunities' | 'profile';

export type FirestoreTimestampLike = {
  toDate?: () => Date;
  seconds?: number;
} | Date | number | null | undefined;

export interface StudentProfile {
  uid: string;
  fullName: string;
  username: string;
  collegeName: string;
  department: string;
  yearOfStudy: YearOfStudy;
  headline: string;
  bio: string;
  skills: string[];
  avatarUrl: string;
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  openToCollaborate: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  accountStatus?: 'active' | 'suspended';
  suspendedReason?: string;
  visibility: 'public';
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface StudentPrivateInfo {
  uid: string;
  email: string;
  phoneNumber: string;
  registerNumber: string;
  updatedAt?: FirestoreTimestampLike;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorCollege: string;
  authorDepartment: string;
  authorAvatarUrl: string;
  postType: PostType;
  title: string;
  content: string;
  skills: string[];
  mediaUrl: string;
  repoUrl?: string;
  demoUrl?: string;
  likesCount: number;
  commentsCount: number;
  visibility: 'public';
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface PostComment {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string;
  text: string;
  createdAt?: FirestoreTimestampLike;
}

export interface TeammateCall {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorCollege: string;
  title: string;
  eventOrProject: string;
  description: string;
  neededSkills: string[];
  teamSize: number;
  deadline: string;
  status: 'open' | 'closed';
  applicantsCount: number;
  visibility: 'public';
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface TeamApplication {
  id: string;
  applicantId: string;
  applicantName: string;
  applicantUsername: string;
  applicantCollege: string;
  message: string;
  skills: string[];
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: FirestoreTimestampLike;
}

export interface Opportunity {
  id: string;
  authorId: string;
  authorName: string;
  authorCollege: string;
  title: string;
  organization: string;
  type: OpportunityType;
  mode: OpportunityMode;
  location: string;
  deadline: string;
  applyUrl: string;
  description: string;
  skills: string[];
  visibility: 'public';
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface RegistrationFormInput {
  fullName: string;
  username: string;
  email: string;
  password: string;
  registerNumber: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  phoneNumber: string;
}

export interface ProfileCompletionInput {
  fullName: string;
  username: string;
  registerNumber: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  phoneNumber: string;
  headline?: string;
  skillsInput?: string;
}

export type ReportTargetType = 'post' | 'student';

export type ReportReason =
  | 'spam'
  | 'harassment'
  | 'inappropriate'
  | 'misinformation'
  | 'impersonation'
  | 'other';

export type ReportStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';

export const REPORT_REASON_OPTIONS: Array<{ value: ReportReason; label: string }> = [
  { value: 'spam', label: 'Spam or self-promotion' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'inappropriate', label: 'Inappropriate or unsafe content' },
  { value: 'misinformation', label: 'Misleading or false information' },
  { value: 'impersonation', label: 'Impersonation or fake profile' },
  { value: 'other', label: 'Other concern' },
];

export interface AdminRecord {
  uid: string;
  email: string;
  role: 'admin' | 'super_admin';
  displayName?: string;
  createdAt?: FirestoreTimestampLike;
}

export interface ContentReport {
  id: string;
  reporterId: string;
  reporterName: string;
  reporterUsername: string;
  targetType: ReportTargetType;
  targetId: string;
  targetTitle: string;
  targetAuthorId: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  resolutionNote?: string;
  reviewedBy?: string;
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export type ModerationAction =
  | 'suspend_student'
  | 'reactivate_student'
  | 'delete_post'
  | 'review_report'
  | 'resolve_report'
  | 'dismiss_report'
  | 'create_opportunity'
  | 'update_opportunity'
  | 'delete_opportunity';

export interface ModerationLog {
  id: string;
  adminId: string;
  adminEmail: string;
  action: ModerationAction;
  targetType: 'student' | 'post' | 'report' | 'opportunity';
  targetId: string;
  targetLabel: string;
  note: string;
  createdAt?: FirestoreTimestampLike;
}

export const SUGGESTED_SKILLS = [
  'React',
  'TypeScript',
  'Python',
  'Machine Learning',
  'UI/UX Design',
  'Node.js',
  'Robotics',
  'Embedded Systems',
  'Flutter',
  'Data Science',
  'Cloud Computing',
  'Cybersecurity',
  'CAD',
  'Bioengineering',
  'Research',
  'Product Management',
  'Firebase',
  'C++',
  'Java',
  'Rust',
] as const;

export const COMMON_DEPARTMENTS = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical & Electronics',
  'Mechanical Engineering',
  'Biomedical Engineering',
  'Civil Engineering',
  'Artificial Intelligence & Data Science',
  'Aerospace Engineering',
  'Design & Architecture',
  'Business & Management',
  'Physics & Applied Sciences',
] as const;
