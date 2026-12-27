import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from '../lib/firebase';
import type {
  Opportunity,
  OpportunityMode,
  OpportunityType,
  Post,
  PostComment,
  PostType,
  StudentPrivateInfo,
  StudentProfile,
  TeamApplication,
  TeammateCall,
  YearOfStudy,
} from '../types';
import { MAX_LENGTHS, normalizeUsername, parseSkills, toMillis } from '../utils/validation';

function sortNewest<T extends { createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => toMillis(b.createdAt as never) - toMillis(a.createdAt as never));
}

// ------------------------------------------------------------------
// Media Upload (Firebase Storage)
// ------------------------------------------------------------------
export async function uploadImageAsset(
  folder: 'avatars' | 'posts',
  uid: string,
  file: File
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, WebP, or GIF).');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const storageRef = ref(storage, `${folder}/${uid}/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

// ------------------------------------------------------------------
// Profiles & Unique Usernames
// ------------------------------------------------------------------
export async function isUsernameAvailable(rawUsername: string): Promise<boolean> {
  const username = normalizeUsername(rawUsername);
  if (username.length < 3) return false;
  const path = `usernames/${username}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', username));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchOwnProfileBundle(uid: string): Promise<{
  profile: StudentProfile | null;
  privateInfo: StudentPrivateInfo | null;
}> {
  let profile: StudentProfile | null = null;
  let privateInfo: StudentPrivateInfo | null = null;

  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      profile = { ...(snap.data() as StudentProfile), uid: snap.id };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  try {
    const privateSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    if (privateSnap.exists()) {
      privateInfo = privateSnap.data() as StudentPrivateInfo;
    }
  } catch (error) {
    // Only log/throw if profile exists and private read genuinely failed
    handleFirestoreError(error, OperationType.GET, `users/${uid}/private/info`);
  }

  return { profile, privateInfo };
}

export async function createStudentAccountDocs(params: {
  uid: string;
  fullName: string;
  username: string;
  email: string;
  phoneNumber: string;
  registerNumber: string;
  collegeName: string;
  department: string;
  yearOfStudy: YearOfStudy;
  headline?: string;
  skills?: string[];
  avatarUrl?: string;
}): Promise<{ profile: StudentProfile; privateInfo: StudentPrivateInfo }> {
  const username = normalizeUsername(params.username);
  const existingUsername = await getDoc(doc(db, 'usernames', username));
  if (existingUsername.exists()) {
    throw new Error('USERNAME_TAKEN');
  }

  const cleanSkills = (params.skills ?? [])
    .map((s) => s.trim().slice(0, MAX_LENGTHS.skillItem))
    .filter(Boolean)
    .slice(0, MAX_LENGTHS.profileSkills);

  const profileData = {
    uid: params.uid,
    fullName: params.fullName.trim().slice(0, MAX_LENGTHS.fullName),
    username,
    collegeName: params.collegeName.trim().slice(0, MAX_LENGTHS.collegeName),
    department: params.department.trim().slice(0, MAX_LENGTHS.department),
    yearOfStudy: params.yearOfStudy,
    headline: (
      params.headline?.trim() ||
      `${params.department.trim()} · ${params.yearOfStudy}`
    ).slice(0, MAX_LENGTHS.headline),
    bio: '',
    skills: cleanSkills,
    avatarUrl: (params.avatarUrl ?? '').trim().slice(0, 500),
    openToCollaborate: true,
    followersCount: 0,
    followingCount: 0,
    postsCount: 0,
    visibility: 'public' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const privateData = {
    uid: params.uid,
    email: params.email.trim().slice(0, MAX_LENGTHS.email),
    phoneNumber: params.phoneNumber.trim().slice(0, MAX_LENGTHS.phoneNumber),
    registerNumber: params.registerNumber.trim().toUpperCase().slice(0, MAX_LENGTHS.registerNumber),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'usernames', username), {
    uid: params.uid,
    username,
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'users', params.uid), profileData);
  batch.set(doc(db, 'users', params.uid, 'private', 'info'), privateData);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }

  return {
    profile: { ...profileData, createdAt: Date.now(), updatedAt: Date.now() },
    privateInfo: { ...privateData, updatedAt: Date.now() },
  };
}

export async function updateStudentProfile(
  uid: string,
  publicUpdates: Partial<{
    fullName: string;
    collegeName: string;
    department: string;
    yearOfStudy: YearOfStudy;
    headline: string;
    bio: string;
    skills: string[];
    avatarUrl: string;
    githubUrl: string;
    linkedinUrl: string;
    portfolioUrl: string;
    openToCollaborate: boolean;
  }>,
  privateUpdates?: Partial<{
    phoneNumber: string;
    registerNumber: string;
    email: string;
  }>
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (publicUpdates.fullName !== undefined) {
    payload.fullName = publicUpdates.fullName.trim().slice(0, MAX_LENGTHS.fullName);
  }
  if (publicUpdates.collegeName !== undefined) {
    payload.collegeName = publicUpdates.collegeName.trim().slice(0, MAX_LENGTHS.collegeName);
  }
  if (publicUpdates.department !== undefined) {
    payload.department = publicUpdates.department.trim().slice(0, MAX_LENGTHS.department);
  }
  if (publicUpdates.yearOfStudy !== undefined) {
    payload.yearOfStudy = publicUpdates.yearOfStudy;
  }
  if (publicUpdates.headline !== undefined) {
    payload.headline = publicUpdates.headline.trim().slice(0, MAX_LENGTHS.headline);
  }
  if (publicUpdates.bio !== undefined) {
    payload.bio = publicUpdates.bio.trim().slice(0, MAX_LENGTHS.bio);
  }
  if (publicUpdates.skills !== undefined) {
    payload.skills = publicUpdates.skills
      .map((s) => s.trim().slice(0, MAX_LENGTHS.skillItem))
      .filter(Boolean)
      .slice(0, MAX_LENGTHS.profileSkills);
  }
  if (publicUpdates.avatarUrl !== undefined) {
    payload.avatarUrl = publicUpdates.avatarUrl.trim().slice(0, 500);
  }
  if (publicUpdates.githubUrl !== undefined) {
    payload.githubUrl = publicUpdates.githubUrl.trim().slice(0, MAX_LENGTHS.url);
  }
  if (publicUpdates.linkedinUrl !== undefined) {
    payload.linkedinUrl = publicUpdates.linkedinUrl.trim().slice(0, MAX_LENGTHS.url);
  }
  if (publicUpdates.portfolioUrl !== undefined) {
    payload.portfolioUrl = publicUpdates.portfolioUrl.trim().slice(0, MAX_LENGTHS.url);
  }
  if (publicUpdates.openToCollaborate !== undefined) {
    payload.openToCollaborate = publicUpdates.openToCollaborate;
  }

  try {
    await updateDoc(doc(db, 'users', uid), payload);
    if (privateUpdates && Object.keys(privateUpdates).length > 0) {
      await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
        ...privateUpdates,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export function subscribePublicStudents(
  onData: (students: StudentProfile[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'users';
  const q = query(collection(db, path), where('visibility', '==', 'public'), limit(60));
  return onSnapshot(
    q,
    (snapshot) => {
      const students = snapshot.docs.map((d) => ({
        ...(d.data() as StudentProfile),
        uid: d.id,
      }));
      onData(sortNewest(students));
    },
    (error) => {
      const wrapped = new Error(error.message);
      onError?.(wrapped);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ------------------------------------------------------------------
// Follows (Atomic Social Graph Sync)
// ------------------------------------------------------------------
export function subscribeFollowing(
  uid: string,
  onData: (followingIds: Set<string>) => void
): Unsubscribe {
  const path = 'follows';
  const q = query(collection(db, path), where('followerId', '==', uid), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const next = new Set<string>();
      for (const d of snapshot.docs) {
        const data = d.data() as { followingId?: string };
        if (data.followingId) next.add(data.followingId);
      }
      onData(next);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function toggleFollowStudent(
  followerId: string,
  followingId: string,
  currentlyFollowing: boolean
): Promise<void> {
  if (followerId === followingId) return;
  const followId = `${followerId}_${followingId}`;
  const batch = writeBatch(db);
  const followRef = doc(db, 'follows', followId);
  const meRef = doc(db, 'users', followerId);
  const targetRef = doc(db, 'users', followingId);

  if (currentlyFollowing) {
    batch.delete(followRef);
    batch.update(meRef, {
      followingCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    batch.update(targetRef, {
      followersCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(followRef, {
      followerId,
      followingId,
      createdAt: serverTimestamp(),
    });
    batch.update(meRef, {
      followingCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    batch.update(targetRef, {
      followersCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `follows/${followId}`);
  }
}

// ------------------------------------------------------------------
// Feed Posts, Likes & Comments
// ------------------------------------------------------------------
export function subscribePosts(
  onData: (posts: Post[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'posts';
  const q = query(collection(db, path), where('visibility', '==', 'public'), limit(60));
  return onSnapshot(
    q,
    (snapshot) => {
      const posts = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<Post, 'id'>),
        id: d.id,
      }));
      onData(sortNewest(posts));
    },
    (error) => {
      onError?.(new Error(error.message));
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createPost(
  author: StudentProfile,
  input: {
    postType: PostType;
    title: string;
    content: string;
    skills: string[];
    mediaUrl?: string;
    repoUrl?: string;
    demoUrl?: string;
  }
): Promise<string> {
  const postRef = doc(collection(db, 'posts'));
  const cleanPayload: Record<string, unknown> = {
    authorId: author.uid,
    authorName: author.fullName.slice(0, MAX_LENGTHS.fullName),
    authorUsername: author.username,
    authorCollege: author.collegeName.slice(0, MAX_LENGTHS.collegeName),
    authorDepartment: author.department.slice(0, MAX_LENGTHS.department),
    authorAvatarUrl: (author.avatarUrl || '').slice(0, 500),
    postType: input.postType,
    title: input.title.trim().slice(0, MAX_LENGTHS.postTitle),
    content: input.content.trim().slice(0, MAX_LENGTHS.postContent),
    skills: input.skills.slice(0, MAX_LENGTHS.postSkills),
    mediaUrl: (input.mediaUrl || '').trim().slice(0, 500),
    likesCount: 0,
    commentsCount: 0,
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.repoUrl?.trim()) {
    cleanPayload.repoUrl = input.repoUrl.trim().slice(0, MAX_LENGTHS.url);
  }
  if (input.demoUrl?.trim()) {
    cleanPayload.demoUrl = input.demoUrl.trim().slice(0, MAX_LENGTHS.url);
  }

  const batch = writeBatch(db);
  batch.set(postRef, cleanPayload);
  batch.update(doc(db, 'users', author.uid), {
    postsCount: increment(1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return postRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${postRef.id}`);
  }
}

export async function deletePost(postId: string, authorId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'posts', postId));
  batch.update(doc(db, 'users', authorId), {
    postsCount: increment(-1),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
  }
}

export async function checkUserLikedPosts(
  uid: string,
  postIds: string[]
): Promise<Set<string>> {
  const liked = new Set<string>();
  const sample = postIds.slice(0, 30);
  await Promise.all(
    sample.map(async (postId) => {
      try {
        const snap = await getDoc(doc(db, 'posts', postId, 'likes', uid));
        if (snap.exists()) liked.add(postId);
      } catch {
        // Ignore single like probe failures quietly
      }
    })
  );
  return liked;
}

export async function togglePostLike(
  postId: string,
  uid: string,
  currentlyLiked: boolean
): Promise<void> {
  const batch = writeBatch(db);
  const likeRef = doc(db, 'posts', postId, 'likes', uid);
  const postRef = doc(db, 'posts', postId);

  if (currentlyLiked) {
    batch.delete(likeRef);
    batch.update(postRef, {
      likesCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(likeRef, {
      uid,
      createdAt: serverTimestamp(),
    });
    batch.update(postRef, {
      likesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `posts/${postId}/likes/${uid}`);
  }
}

export async function loadPostComments(postId: string): Promise<PostComment[]> {
  const path = `posts/${postId}/comments`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    const comments = snap.docs.map((d) => ({
      ...(d.data() as Omit<PostComment, 'id'>),
      id: d.id,
    }));
    return comments.sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addPostComment(
  postId: string,
  author: StudentProfile,
  text: string
): Promise<PostComment> {
  const commentRef = doc(collection(db, 'posts', postId, 'comments'));
  const commentPayload = {
    authorId: author.uid,
    authorName: author.fullName.slice(0, MAX_LENGTHS.fullName),
    authorUsername: author.username,
    authorAvatarUrl: (author.avatarUrl || '').slice(0, 500),
    text: text.trim().slice(0, MAX_LENGTHS.commentText),
    createdAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(commentRef, commentPayload);
  batch.update(doc(db, 'posts', postId), {
    commentsCount: increment(1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      ...commentPayload,
      id: commentRef.id,
      createdAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${postId}/comments/${commentRef.id}`);
  }
}

// ------------------------------------------------------------------
// Teammate Calls & Applications
// ------------------------------------------------------------------
export function subscribeTeammateCalls(
  onData: (calls: TeammateCall[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'teammateCalls';
  const q = query(collection(db, path), where('visibility', '==', 'public'), limit(60));
  return onSnapshot(
    q,
    (snapshot) => {
      const calls = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<TeammateCall, 'id'>),
        id: d.id,
      }));
      onData(sortNewest(calls));
    },
    (error) => {
      onError?.(new Error(error.message));
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createTeammateCall(
  author: StudentProfile,
  input: {
    title: string;
    eventOrProject: string;
    description: string;
    neededSkills: string[];
    teamSize: number;
    deadline: string;
  }
): Promise<string> {
  const refDoc = doc(collection(db, 'teammateCalls'));
  const payload = {
    authorId: author.uid,
    authorName: author.fullName.slice(0, MAX_LENGTHS.fullName),
    authorUsername: author.username,
    authorCollege: author.collegeName.slice(0, MAX_LENGTHS.collegeName),
    title: input.title.trim().slice(0, MAX_LENGTHS.callTitle),
    eventOrProject: input.eventOrProject.trim().slice(0, MAX_LENGTHS.eventOrProject),
    description: input.description.trim().slice(0, MAX_LENGTHS.callDescription),
    neededSkills: input.neededSkills.slice(0, MAX_LENGTHS.postSkills),
    teamSize: Math.min(12, Math.max(2, Math.round(input.teamSize))),
    deadline: input.deadline.trim().slice(0, MAX_LENGTHS.deadline),
    status: 'open' as const,
    applicantsCount: 0,
    visibility: 'public' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(refDoc, payload);
    return refDoc.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `teammateCalls/${refDoc.id}`);
  }
}

export async function toggleTeammateCallStatus(
  callId: string,
  nextStatus: 'open' | 'closed'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'teammateCalls', callId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `teammateCalls/${callId}`);
  }
}

export async function deleteTeammateCall(callId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'teammateCalls', callId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teammateCalls/${callId}`);
  }
}

export async function applyToTeammateCall(
  callId: string,
  applicant: StudentProfile,
  message: string,
  skillsInput: string
): Promise<void> {
  const appRef = doc(db, 'teammateCalls', callId, 'applications', applicant.uid);
  const callRef = doc(db, 'teammateCalls', callId);
  const existing = await getDoc(appRef);
  if (existing.exists()) {
    throw new Error('You have already applied to this team call.');
  }

  const batch = writeBatch(db);
  batch.set(appRef, {
    applicantId: applicant.uid,
    applicantName: applicant.fullName.slice(0, MAX_LENGTHS.fullName),
    applicantUsername: applicant.username,
    applicantCollege: applicant.collegeName.slice(0, MAX_LENGTHS.collegeName),
    message: message.trim().slice(0, MAX_LENGTHS.applicationMessage),
    skills: parseSkills(skillsInput, MAX_LENGTHS.postSkills),
    status: 'pending',
    createdAt: serverTimestamp(),
  });
  batch.update(callRef, {
    applicantsCount: increment(1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `teammateCalls/${callId}/applications/${applicant.uid}`);
  }
}

export async function loadCallApplications(callId: string): Promise<TeamApplication[]> {
  const path = `teammateCalls/${callId}/applications`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<TeamApplication, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateApplicationStatus(
  callId: string,
  applicantId: string,
  status: 'accepted' | 'declined'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'teammateCalls', callId, 'applications', applicantId), {
      status,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `teammateCalls/${callId}/applications/${applicantId}`
    );
  }
}

// ------------------------------------------------------------------
// Opportunities & Bookmarks
// ------------------------------------------------------------------
export function subscribeOpportunities(
  onData: (opportunities: Opportunity[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'opportunities';
  const q = query(collection(db, path), where('visibility', '==', 'public'), limit(60));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<Opportunity, 'id'>),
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

export function subscribeSavedOpportunities(
  uid: string,
  onData: (savedIds: Set<string>) => void
): Unsubscribe {
  const path = `users/${uid}/savedOpportunities`;
  return onSnapshot(
    query(collection(db, path), limit(100)),
    (snapshot) => {
      const set = new Set<string>();
      for (const d of snapshot.docs) set.add(d.id);
      onData(set);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createOpportunity(
  author: StudentProfile,
  input: {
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
): Promise<string> {
  const refDoc = doc(collection(db, 'opportunities'));
  const payload = {
    authorId: author.uid,
    authorName: author.fullName.slice(0, MAX_LENGTHS.fullName),
    authorCollege: author.collegeName.slice(0, MAX_LENGTHS.collegeName),
    title: input.title.trim().slice(0, MAX_LENGTHS.opportunityTitle),
    organization: input.organization.trim().slice(0, MAX_LENGTHS.organization),
    type: input.type,
    mode: input.mode,
    location: input.location.trim().slice(0, MAX_LENGTHS.location),
    deadline: input.deadline.trim().slice(0, MAX_LENGTHS.deadline),
    applyUrl: input.applyUrl.trim().slice(0, MAX_LENGTHS.applyUrl),
    description: input.description.trim().slice(0, MAX_LENGTHS.opportunityDescription),
    skills: input.skills.slice(0, MAX_LENGTHS.postSkills),
    visibility: 'public' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(refDoc, payload);
    return refDoc.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `opportunities/${refDoc.id}`);
  }
}

export async function deleteOpportunity(opportunityId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'opportunities', opportunityId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `opportunities/${opportunityId}`);
  }
}

export async function toggleSaveOpportunity(
  uid: string,
  opportunityId: string,
  currentlySaved: boolean
): Promise<void> {
  const refDoc = doc(db, 'users', uid, 'savedOpportunities', opportunityId);
  try {
    if (currentlySaved) {
      await deleteDoc(refDoc);
    } else {
      await setDoc(refDoc, {
        opportunityId,
        savedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/savedOpportunities/${opportunityId}`);
  }
}

// ------------------------------------------------------------------
// Explicit user-triggered sample starter pack (<= 6 docs, never auto-run)
// ------------------------------------------------------------------
export async function seedStarterCommunityData(author: StudentProfile): Promise<void> {
  const batch = writeBatch(db);

  const post1Ref = doc(collection(db, 'posts'));
  batch.set(post1Ref, {
    authorId: author.uid,
    authorName: author.fullName,
    authorUsername: author.username,
    authorCollege: author.collegeName,
    authorDepartment: author.department,
    authorAvatarUrl: author.avatarUrl || '',
    postType: 'project',
    title: 'Solar-Powered Autonomous Campus Rover',
    content:
      'Designed an aluminum chassis rover with custom power routing and LiDAR obstacle avoidance for our inter-college robotics showcase. Looking for feedback on low-light path planning.',
    skills: ['Robotics', 'Embedded Systems', 'C++', 'CAD'],
    mediaUrl: '/src/assets/images/project_robotics_rover_1797922699447.jpg',
    likesCount: 0,
    commentsCount: 0,
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const post2Ref = doc(collection(db, 'posts'));
  batch.set(post2Ref, {
    authorId: author.uid,
    authorName: author.fullName,
    authorUsername: author.username,
    authorCollege: author.collegeName,
    authorDepartment: author.department,
    authorAvatarUrl: author.avatarUrl || '',
    postType: 'innovation',
    title: 'Peer Study Planner & Wireframe System',
    content:
      'Mapped out a distraction-free sprint board for exam weeks and team capstone milestones. Focused on crisp typography, keyboard shortcuts, and accessible contrast.',
    skills: ['UI/UX Design', 'React', 'TypeScript'],
    mediaUrl: '/src/assets/images/project_campus_app_1797922697654.jpg',
    likesCount: 0,
    commentsCount: 0,
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const post3Ref = doc(collection(db, 'posts'));
  batch.set(post3Ref, {
    authorId: author.uid,
    authorName: author.fullName,
    authorUsername: author.username,
    authorCollege: author.collegeName,
    authorDepartment: author.department,
    authorAvatarUrl: author.avatarUrl || '',
    postType: 'achievement',
    title: 'Microfluidic Diagnostics Research Milestone',
    content:
      'Completed our first round of optical imaging tests on portable microfluidic chips in the bioengineering lab. Grateful to the cross-department lab team for helping validate calibration.',
    skills: ['Bioengineering', 'Data Science', 'Research'],
    mediaUrl: '/src/assets/images/project_biotech_lab_1797922701128.jpg',
    likesCount: 0,
    commentsCount: 0,
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const callRef = doc(collection(db, 'teammateCalls'));
  batch.set(callRef, {
    authorId: author.uid,
    authorName: author.fullName,
    authorUsername: author.username,
    authorCollege: author.collegeName,
    title: 'Seeking ML & Frontend Partners for Smart Campus Hack',
    eventOrProject: 'National Collegiate Hackathon 2027',
    description:
      'Building a real-time classroom occupancy and energy saver dashboard for university buildings. Need one student comfortable with Python forecasting and one designer-developer.',
    neededSkills: ['Python', 'Machine Learning', 'React', 'UI/UX Design'],
    teamSize: 4,
    deadline: '2027-02-20',
    status: 'open',
    applicantsCount: 0,
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const opp1Ref = doc(collection(db, 'opportunities'));
  batch.set(opp1Ref, {
    authorId: author.uid,
    authorName: author.fullName,
    authorCollege: author.collegeName,
    title: 'Software Engineering Summer Internship',
    organization: 'OpenGrid Labs',
    type: 'internship',
    mode: 'hybrid',
    location: 'Bengaluru / Hybrid',
    deadline: '2027-03-01',
    applyUrl: 'https://careers.google.com',
    description:
      'Twelve-week undergraduate engineering internship working on distributed energy telemetry tools, React dashboards, and cloud APIs with dedicated mentorship.',
    skills: ['TypeScript', 'React', 'Node.js', 'Cloud Computing'],
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const opp2Ref = doc(collection(db, 'opportunities'));
  batch.set(opp2Ref, {
    authorId: author.uid,
    authorName: author.fullName,
    authorCollege: author.collegeName,
    title: 'Inter-University Hardware & AI Buildathon',
    organization: 'Campus Innovation Collective',
    type: 'hackathon',
    mode: 'onsite',
    location: 'Main Innovation Atrium',
    deadline: '2027-02-10',
    applyUrl: '',
    description:
      '36-hour collaborative sprint bringing engineering, design, and science students together to ship working sustainability prototypes.',
    skills: ['Robotics', 'Python', 'UI/UX Design', 'Embedded Systems'],
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'users', author.uid), {
    postsCount: increment(3),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'posts');
  }
}
