import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  db,
  googleProvider,
  initFirebaseAnalytics,
  validateFirestoreConnection,
} from '../config/firebase';
import { UserProfile, UserRole } from '../types/questionBank';
import {
  formatFirebaseAuthErrorBn,
  handleFirestoreError,
  OperationType,
} from '../utils/firestoreErrors';
import { sanitizeText } from '../utils/sanitize';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  role: UserRole;
  isAdmin: boolean;
  isEmailVerified: boolean;
  authBusy: boolean;
  authError: string;
  clearAuthError: () => void;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (displayName: string, email: string, password: string) => Promise<boolean>;
  signInWithGoogle: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isBootstrapAdminUser(firebaseUser: User | null): boolean {
  if (!firebaseUser || !firebaseUser.email) return false;
  return (
    firebaseUser.emailVerified === true &&
    firebaseUser.email.trim().toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase()
  );
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    void validateFirestoreConnection();
    void initFirebaseAnalytics();
  }, []);

  const syncUserProfile = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const userPath = `users/${uid}`;
    const fallbackDisplayName =
      sanitizeText(firebaseUser.displayName, 100) ||
      sanitizeText(firebaseUser.email?.split('@')[0], 80) ||
      'শিক্ষার্থী';
    const cleanEmail = sanitizeText(firebaseUser.email, 200) || '';

    let resolvedAdminMarker = false;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', uid));
      resolvedAdminMarker = adminSnap.exists();
    } catch {
      resolvedAdminMarker = false;
    }
    setHasAdminDoc(resolvedAdminMarker);

    try {
      const userRef = doc(db, 'users', uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data();
        const loadedProfile: UserProfile = {
          uid,
          displayName: sanitizeText(String(data.displayName || fallbackDisplayName), 120),
          email: sanitizeText(String(data.email || cleanEmail), 200),
          role: data.role === 'admin' ? 'admin' : 'student',
          bookmarks: Array.isArray(data.bookmarks)
            ? data.bookmarks.filter((item): item is string => typeof item === 'string').slice(0, 500)
            : [],
          createdAtIso:
            typeof data.createdAtIso === 'string' ? data.createdAtIso : new Date().toISOString(),
        };
        setProfile(loadedProfile);
      } else {
        const nowIso = new Date().toISOString();
        const newProfilePayload = {
          uid,
          displayName: fallbackDisplayName,
          email: cleanEmail,
          role: 'student' as const,
          bookmarks: [] as string[],
          createdAtIso: nowIso,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfilePayload);
        setProfile({
          uid,
          displayName: fallbackDisplayName,
          email: cleanEmail,
          role: 'student',
          bookmarks: [],
          createdAtIso: nowIso,
        });
      }
    } catch (err) {
      // Fall back gracefully if Firestore rules are pending deployment while still reporting structured info
      setProfile({
        uid,
        displayName: fallbackDisplayName,
        email: cleanEmail,
        role: isBootstrapAdminUser(firebaseUser) || resolvedAdminMarker ? 'admin' : 'student',
        bookmarks: [],
        createdAtIso: new Date().toISOString(),
      });
      try {
        handleFirestoreError(err, OperationType.WRITE, userPath);
      } catch {
        // Logged via handleFirestoreError; keep auth session usable
      }
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await syncUserProfile(firebaseUser);
      } else {
        setProfile(null);
        setHasAdminDoc(false);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [syncUserProfile]);

  const isAdmin = useMemo(() => {
    if (!user) return false;
    if (isBootstrapAdminUser(user)) return true;
    if (user.emailVerified && hasAdminDoc) return true;
    if (user.emailVerified && profile?.role === 'admin') return true;
    return false;
  }, [user, hasAdminDoc, profile]);

  const role: UserRole = isAdmin ? 'admin' : 'student';

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<boolean> => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return true;
    } catch (err) {
      setAuthError(formatFirebaseAuthErrorBn(err));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (displayName: string, email: string, password: string): Promise<boolean> => {
      setAuthError('');
      setAuthBusy(true);
      try {
        const cleanName = sanitizeText(displayName, 100) || 'শিক্ষার্থী';
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: cleanName });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Verification email sending is best-effort
        }
        await syncUserProfile(cred.user);
        return true;
      } catch (err) {
        setAuthError(formatFirebaseAuthErrorBn(err));
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [syncUserProfile]
  );

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      setAuthError(formatFirebaseAuthErrorBn(err));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return true;
    } catch (err) {
      setAuthError(formatFirebaseAuthErrorBn(err));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const resendVerificationEmail = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthError('');
    setAuthBusy(true);
    try {
      await sendEmailVerification(auth.currentUser);
      return true;
    } catch (err) {
      setAuthError(formatFirebaseAuthErrorBn(err));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async (): Promise<void> => {
    setAuthError('');
    await signOut(auth);
  }, []);

  const getIdToken = useCallback(async (forceRefresh = false): Promise<string | null> => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken(forceRefresh);
    } catch {
      return null;
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      role,
      isAdmin,
      isEmailVerified: Boolean(user?.emailVerified),
      authBusy,
      authError,
      clearAuthError: () => setAuthError(''),
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      sendPasswordReset,
      resendVerificationEmail,
      signOutUser,
      getIdToken,
    }),
    [
      user,
      profile,
      authReady,
      role,
      isAdmin,
      authBusy,
      authError,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      sendPasswordReset,
      resendVerificationEmail,
      signOutUser,
      getIdToken,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
