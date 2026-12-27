import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDocFromServer,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AdminRecord,
  ContentReport,
  ModerationAction,
  ModerationLog,
  OpportunityMode,
  OpportunityType,
  ReportReason,
  ReportStatus,
  ReportTargetType,
  StudentProfile,
} from '../types';
import { MAX_LENGTHS, toMillis } from '../utils/validation';

function sortNewest<T extends { createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => toMillis(b.createdAt as never) - toMillis(a.createdAt as never));
}

// ------------------------------------------------------------------
// Trusted Admin Authorization Check (server-verified /admins/{uid})
// Never uses localStorage, URL params, or editable user profile fields.
// ------------------------------------------------------------------
export async function verifyAdminRecord(uid: string): Promise<AdminRecord | null> {
  if (!uid) return null;
  try {
    const snap = await getDocFromServer(doc(db, 'admins', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as Omit<AdminRecord, 'uid'>;
    return {
      uid: snap.id,
      email: data.email ?? '',
      role: data.role === 'super_admin' ? 'super_admin' : 'admin',
      displayName: data.displayName,
      createdAt: data.createdAt,
    };
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------
// Student-facing Content & Profile Reporting
// ------------------------------------------------------------------
export async function submitReport(
  reporter: StudentProfile,
  input: {
    targetType: ReportTargetType;
    targetId: string;
    targetTitle: string;
    targetAuthorId: string;
    reason: ReportReason;
    details: string;
  }
): Promise<string> {
  const reportRef = doc(collection(db, 'reports'));
  const payload = {
    reporterId: reporter.uid,
    reporterName: reporter.fullName.slice(0, MAX_LENGTHS.fullName),
    reporterUsername: reporter.username,
    targetType: input.targetType,
    targetId: input.targetId,
    targetTitle: input.targetTitle.trim().slice(0, 160),
    targetAuthorId: input.targetAuthorId,
    reason: input.reason,
    details: input.details.trim().slice(0, MAX_LENGTHS.reportDetails),
    status: 'pending' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(reportRef, payload);
    return reportRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${reportRef.id}`);
  }
}

// ------------------------------------------------------------------
// Real Aggregate Metrics for Admin Overview (getCountFromServer)
// ------------------------------------------------------------------
export interface AdminMetrics {
  totalStudents: number;
  totalPosts: number;
  totalProjects: number;
  pendingReports: number;
}

export async function fetchAdminMetrics(): Promise<AdminMetrics> {
  try {
    const [studentsSnap, postsSnap, projectsSnap, pendingReportsSnap] = await Promise.all([
      getCountFromServer(query(collection(db, 'users'), where('visibility', '==', 'public'))),
      getCountFromServer(query(collection(db, 'posts'), where('visibility', '==', 'public'))),
      getCountFromServer(
        query(
          collection(db, 'posts'),
          where('visibility', '==', 'public'),
          where('postType', '==', 'project')
        )
      ),
      getCountFromServer(query(collection(db, 'reports'), where('status', '==', 'pending'))),
    ]);

    return {
      totalStudents: studentsSnap.data().count,
      totalPosts: postsSnap.data().count,
      totalProjects: projectsSnap.data().count,
      pendingReports: pendingReportsSnap.data().count,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_metrics');
  }
}

// ------------------------------------------------------------------
// Admin Real-time Subscriptions
// ------------------------------------------------------------------
export function subscribeAllReports(
  onData: (reports: ContentReport[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'reports';
  return onSnapshot(
    query(collection(db, path), limit(100)),
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<ContentReport, 'id'>),
        id: d.id,
      }));
      onData(sortNewest(items));
    },
    (error) => {
      onError?.(new Error(error.message));
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeModerationLogs(
  onData: (logs: ModerationLog[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'moderationLogs';
  return onSnapshot(
    query(collection(db, path), limit(100)),
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<ModerationLog, 'id'>),
        id: d.id,
      }));
      onData(sortNewest(items));
    },
    (error) => {
      onError?.(new Error(error.message));
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ------------------------------------------------------------------
// Helper to append immutable audit log entry inside a batch
// ------------------------------------------------------------------
function addLogToBatch(
  batch: ReturnType<typeof writeBatch>,
  admin: AdminRecord,
  action: ModerationAction,
  targetType: 'student' | 'post' | 'report' | 'opportunity',
  targetId: string,
  targetLabel: string,
  note: string
) {
  const logRef = doc(collection(db, 'moderationLogs'));
  batch.set(logRef, {
    adminId: admin.uid,
    adminEmail: admin.email.slice(0, MAX_LENGTHS.email),
    action,
    targetType,
    targetId: targetId.slice(0, 128),
    targetLabel: targetLabel.slice(0, 160),
    note: note.trim().slice(0, MAX_LENGTHS.resolutionNote),
    createdAt: serverTimestamp(),
  });
}

// ------------------------------------------------------------------
// Student Account Suspension & Reactivation
// ------------------------------------------------------------------
export async function setStudentAccountStatus(
  admin: AdminRecord,
  student: StudentProfile,
  status: 'active' | 'suspended',
  reason: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', student.uid), {
    accountStatus: status,
    suspendedReason: status === 'suspended' ? reason.trim().slice(0, MAX_LENGTHS.suspendedReason) : '',
    updatedAt: serverTimestamp(),
  });
  addLogToBatch(
    batch,
    admin,
    status === 'suspended' ? 'suspend_student' : 'reactivate_student',
    'student',
    student.uid,
    `${student.fullName} (@${student.username})`,
    reason || (status === 'suspended' ? 'Account suspended by administrator.' : 'Account reactivated.')
  );
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${student.uid}`);
  }
}

// ------------------------------------------------------------------
// Post Removal & Report Resolution
// ------------------------------------------------------------------
export async function deletePostAsAdmin(
  admin: AdminRecord,
  postId: string,
  postTitle: string,
  note: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'posts', postId));
  addLogToBatch(
    batch,
    admin,
    'delete_post',
    'post',
    postId,
    postTitle,
    note || 'Removed by administrator during moderation review.'
  );
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
  }
}

export async function updateReportStatusAsAdmin(
  admin: AdminRecord,
  report: ContentReport,
  nextStatus: ReportStatus,
  resolutionNote: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'reports', report.id), {
    status: nextStatus,
    resolutionNote: resolutionNote.trim().slice(0, MAX_LENGTHS.resolutionNote),
    reviewedBy: admin.uid,
    updatedAt: serverTimestamp(),
  });

  const action: ModerationAction =
    nextStatus === 'resolved'
      ? 'resolve_report'
      : nextStatus === 'dismissed'
        ? 'dismiss_report'
        : 'review_report';

  addLogToBatch(
    batch,
    admin,
    action,
    'report',
    report.id,
    report.targetTitle,
    resolutionNote || `Report status changed to ${nextStatus}.`
  );

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${report.id}`);
  }
}

export async function removeReportedPostAndResolve(
  admin: AdminRecord,
  report: ContentReport,
  note: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'posts', report.targetId));
  batch.update(doc(db, 'reports', report.id), {
    status: 'resolved',
    resolutionNote: (note.trim() || 'Post removed for policy violation.').slice(
      0,
      MAX_LENGTHS.resolutionNote
    ),
    reviewedBy: admin.uid,
    updatedAt: serverTimestamp(),
  });
  addLogToBatch(
    batch,
    admin,
    'delete_post',
    'post',
    report.targetId,
    report.targetTitle,
    note || 'Removed from report queue.'
  );
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reports/${report.id}`);
  }
}

// ------------------------------------------------------------------
// Admin Opportunity CRUD (with Audit Trail)
// ------------------------------------------------------------------
export interface AdminOpportunityInput {
  title: string;
  organization: string;
  type: OpportunityType;
  mode: OpportunityMode;
  location: string;
  deadline: string;
  applyUrl: string;
  description: string;
  skills: string[];
}

export async function createOpportunityAsAdmin(
  admin: AdminRecord,
  input: AdminOpportunityInput
): Promise<string> {
  const oppRef = doc(collection(db, 'opportunities'));
  const batch = writeBatch(db);
  batch.set(oppRef, {
    authorId: admin.uid,
    authorName: (admin.displayName || 'SkillMate Admin').slice(0, MAX_LENGTHS.fullName),
    authorCollege: 'SkillMate Administration',
    title: input.title.trim().slice(0, MAX_LENGTHS.opportunityTitle),
    organization: input.organization.trim().slice(0, MAX_LENGTHS.organization),
    type: input.type,
    mode: input.mode,
    location: input.location.trim().slice(0, MAX_LENGTHS.location),
    deadline: input.deadline.trim().slice(0, MAX_LENGTHS.deadline),
    applyUrl: input.applyUrl.trim().slice(0, MAX_LENGTHS.applyUrl),
    description: input.description.trim().slice(0, MAX_LENGTHS.opportunityDescription),
    skills: input.skills.slice(0, MAX_LENGTHS.postSkills),
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  addLogToBatch(
    batch,
    admin,
    'create_opportunity',
    'opportunity',
    oppRef.id,
    input.title,
    `Created ${input.type} listing for ${input.organization}.`
  );
  try {
    await batch.commit();
    return oppRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `opportunities/${oppRef.id}`);
  }
}

export async function updateOpportunityAsAdmin(
  admin: AdminRecord,
  opportunityId: string,
  input: AdminOpportunityInput
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'opportunities', opportunityId), {
    title: input.title.trim().slice(0, MAX_LENGTHS.opportunityTitle),
    organization: input.organization.trim().slice(0, MAX_LENGTHS.organization),
    type: input.type,
    mode: input.mode,
    location: input.location.trim().slice(0, MAX_LENGTHS.location),
    deadline: input.deadline.trim().slice(0, MAX_LENGTHS.deadline),
    applyUrl: input.applyUrl.trim().slice(0, MAX_LENGTHS.applyUrl),
    description: input.description.trim().slice(0, MAX_LENGTHS.opportunityDescription),
    skills: input.skills.slice(0, MAX_LENGTHS.postSkills),
    updatedAt: serverTimestamp(),
  });
  addLogToBatch(
    batch,
    admin,
    'update_opportunity',
    'opportunity',
    opportunityId,
    input.title,
    `Updated ${input.type} listing details.`
  );
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `opportunities/${opportunityId}`);
  }
}

export async function deleteOpportunityAsAdmin(
  admin: AdminRecord,
  opportunityId: string,
  title: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'opportunities', opportunityId));
  addLogToBatch(
    batch,
    admin,
    'delete_opportunity',
    'opportunity',
    opportunityId,
    title,
    'Deleted opportunity listing.'
  );
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `opportunities/${opportunityId}`);
  }
}

export async function deleteReportAsAdmin(reportId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reports', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reports/${reportId}`);
  }
}
