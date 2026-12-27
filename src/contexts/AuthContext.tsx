import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateAuthProfile,
  type User,
} from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  auth,
  googleProvider,
  isFirebaseConfigured,
  testConnection,
} from '../lib/firebase';
import {
  createStudentAccountDocs,
  fetchOwnProfileBundle,
} from '../services/skillmateService';
import { verifyAdminRecord } from '../services/adminService';
import type {
  AdminRecord,
  ProfileCompletionInput,
  RegistrationFormInput,
  StudentPrivateInfo,
  StudentProfile,
  YearOfStudy,
} from '../types';
import { normalizeUsername, parseSkills } from '../utils/validation';

interface AuthContextValue {
  user: User | null;
  profile: StudentProfile | null;
  privateInfo: StudentPrivateInfo | null;
  adminRecord: AdminRecord | null;
  isAdmin: boolean;
  adminLoading: boolean;
  authReady: boolean;
  profileLoading: boolean;
  needsProfileCompletion: boolean;
  firebaseOffline: boolean;
  pendingDraft: Partial<ProfileCompletionInput> | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (input: RegistrationFormInput) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  completeStudentProfile: (input: ProfileCompletionInput) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  refreshOwnProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  const message = error instanceof Error ? error.message : String(error);

  if (message === 'USERNAME_TAKEN') {
    return 'That username is already taken. Please pick a unique handle.';
  }
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please double-check and try again.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Enable it under Authentication > Sign-in method > Email/Password, or continue with Google.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups for this site.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error while reaching Firebase. Check your connection and try again.';
    default:
      return message || 'Authentication failed. Please try again.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<StudentPrivateInfo | null>(null);
  const [adminRecord, setAdminRecord] = useState<AdminRecord | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [firebaseOffline, setFirebaseOffline] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<Partial<ProfileCompletionInput> | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthReady(true);
      return;
    }

    testConnection().then((res) => {
      if (res.offline) setFirebaseOffline(true);
    });

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setPrivateInfo(null);
        setAdminRecord(null);
        setAdminLoading(false);
        setPendingDraft(null);
        setAuthReady(true);
        return;
      }

      setProfileLoading(true);
      setAdminLoading(true);
      try {
        const [bundle, verifiedAdmin] = await Promise.all([
          fetchOwnProfileBundle(nextUser.uid).catch((err) => {
            console.error('Failed to load profile bundle:', err);
            return { profile: null, privateInfo: null };
          }),
          verifyAdminRecord(nextUser.uid),
        ]);
        setProfile(bundle.profile);
        setPrivateInfo(bundle.privateInfo);
        setAdminRecord(verifiedAdmin);
      } finally {
        setProfileLoading(false);
        setAdminLoading(false);
        setAuthReady(true);
      }
    });

    return unsub;
  }, []);

  const refreshOwnProfile = useCallback(async () => {
    if (!user) return;
    const bundle = await fetchOwnProfileBundle(user.uid);
    setProfile(bundle.profile);
    setPrivateInfo(bundle.privateInfo);
  }, [user]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerWithEmail = useCallback(async (input: RegistrationFormInput) => {
    const cleanUsername = normalizeUsername(input.username);
    const cred = await createUserWithEmailAndPassword(
      auth,
      input.email.trim(),
      input.password
    );

    try {
      await updateAuthProfile(cred.user, {
        displayName: input.fullName.trim(),
      });
    } catch {
      // Non-fatal
    }

    // Attempt email verification softly
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Non-fatal if sending fails in sandbox
    }

    setPendingDraft({
      fullName: input.fullName.trim(),
      username: cleanUsername,
      registerNumber: input.registerNumber.trim().toUpperCase(),
      collegeName: input.collegeName.trim(),
      department: input.department.trim(),
      yearOfStudy: input.yearOfStudy,
      phoneNumber: input.phoneNumber.trim(),
    });

    const bundle = await createStudentAccountDocs({
      uid: cred.user.uid,
      fullName: input.fullName,
      username: cleanUsername,
      email: input.email,
      phoneNumber: input.phoneNumber,
      registerNumber: input.registerNumber,
      collegeName: input.collegeName,
      department: input.department,
      yearOfStudy: input.yearOfStudy as YearOfStudy,
    });

    setProfile(bundle.profile);
    setPrivateInfo(bundle.privateInfo);
    setPendingDraft(null);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const completeStudentProfile = useCallback(
    async (input: ProfileCompletionInput) => {
      if (!auth.currentUser) {
        throw new Error('You must be signed in to complete your profile.');
      }
      const skills = input.skillsInput ? parseSkills(input.skillsInput) : [];
      const bundle = await createStudentAccountDocs({
        uid: auth.currentUser.uid,
        fullName: input.fullName,
        username: input.username,
        email: auth.currentUser.email ?? '',
        phoneNumber: input.phoneNumber,
        registerNumber: input.registerNumber,
        collegeName: input.collegeName,
        department: input.department,
        yearOfStudy: input.yearOfStudy as YearOfStudy,
        headline: input.headline,
        skills,
        avatarUrl: auth.currentUser.photoURL ?? '',
      });
      setProfile(bundle.profile);
      setPrivateInfo(bundle.privateInfo);
      setPendingDraft(null);
    },
    []
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshVerificationStatus = useCallback(async () => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    setUser(auth.currentUser);
    return auth.currentUser.emailVerified;
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setPrivateInfo(null);
    setAdminRecord(null);
    setPendingDraft(null);
  }, []);

  const needsProfileCompletion = Boolean(
    user && authReady && !profileLoading && !profile && !adminRecord
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        privateInfo,
        adminRecord,
        isAdmin: Boolean(adminRecord),
        adminLoading,
        authReady,
        profileLoading,
        needsProfileCompletion,
        firebaseOffline,
        pendingDraft,
        signInWithEmail,
        registerWithEmail,
        signInWithGoogle,
        completeStudentProfile,
        resendVerificationEmail,
        refreshVerificationStatus,
        refreshOwnProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
