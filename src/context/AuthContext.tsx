import { allowedWorkspaces, defaultWorkspaceForRole } from '../lib/workspaces.ts';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, runTransaction, setDoc, updateDoc } from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  createUserWithEmailAndPassword,
  db,
  handleFirestoreError,
  logOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithGoogle,
  testFirestoreConnection,
  updateProfile,
} from '../lib/firebase.ts';
import type { LanguageCode, UserProfile, UserRole } from '../types/hackarena.ts';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  profileError: string | null;
  authReady: boolean;
  workspaces: string[];
  defaultWorkspace: string;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  signInGoogle: () => Promise<User>;
  signInEmail: (email: string, password: string) => Promise<User>;
  registerEmail: (name: string, email: string, password: string, lang: LanguageCode) => Promise<User>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  updateUserProfile: (
    patch: Partial<
      Pick<
        UserProfile,
        | 'displayName'
        | 'photoURL'
        | 'country'
        | 'city'
        | 'username'
        | 'bio'
        | 'githubUrl'
        | 'telegram'
        | 'linkedin'
        | 'portfolioUrl'
        | 'skills'
        | 'publicProfileSettings'
        | 'language'
      >
    >,
  ) => Promise<{ ok: boolean; warning?: string }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const EXTENDED_PROFILE_PREFIX = 'hackarena_ext_profile_';

function readExtendedProfile(uid: string): Partial<UserProfile> {
  try {
    const raw = window.localStorage.getItem(`${EXTENDED_PROFILE_PREFIX}${uid}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    // Never load role/status/admin fields from localStorage
    return {
      username: typeof parsed.username === 'string' ? parsed.username : '',
      city: typeof parsed.city === 'string' ? parsed.city : '',
      telegram: typeof parsed.telegram === 'string' ? parsed.telegram : '',
      linkedin: typeof parsed.linkedin === 'string' ? parsed.linkedin : '',
      portfolioUrl: typeof parsed.portfolioUrl === 'string' ? parsed.portfolioUrl : '',
      publicProfileSettings:
        parsed.publicProfileSettings && typeof parsed.publicProfileSettings === 'object'
          ? parsed.publicProfileSettings
          : undefined,
    };
  } catch {
    return {};
  }
}

function saveExtendedProfile(uid: string, ext: Partial<UserProfile>) {
  try {
    const clean = {
      username: ext.username || '',
      city: ext.city || '',
      telegram: ext.telegram || '',
      linkedin: ext.linkedin || '',
      portfolioUrl: ext.portfolioUrl || '',
      publicProfileSettings: ext.publicProfileSettings || undefined,
    };
    window.localStorage.setItem(`${EXTENDED_PROFILE_PREFIX}${uid}`, JSON.stringify(clean));
  } catch {
    // ignore storage errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const loadProfileForUser = useCallback(async (user: User) => {
    const isBootstrappedAdmin =
      user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    const userRef = doc(db, 'users', user.uid);
    const ext = readExtendedProfile(user.uid);

    try {
      const snap = await getDoc(userRef);
      if (auth.currentUser?.uid !== user.uid) return;
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        setProfile({ ...ext, ...data });
        setProfileError(null);
      } else {
        const now = new Date().toISOString();
        // Only write keys permitted by firestore.rules isValidUser
        const newProfile: UserProfile = {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || user.email?.split('@')[0] || 'Participant',
          photoURL: user.photoURL || '',
          role: isBootstrappedAdmin ? 'SUPER_ADMIN' : 'USER',
          status: 'ACTIVE',
          language: 'ru',
          country: '',
          bio: '',
          githubUrl: '',
          skills: [],
          createdAt: now,
          updatedAt: now,
        };
        await setDoc(userRef, newProfile);
        if (isBootstrappedAdmin) {
          await setDoc(doc(db, 'admins', user.uid), {
            email: user.email || '',
            createdAt: now,
          });
        }
        if (auth.currentUser?.uid === user.uid) {
          setProfile({ ...ext, ...newProfile });
          setProfileError(null);
        }
      }
    } catch (err) {
      // Fail closed: NEVER grant elevated roles on profile load failure
      console.error('Could not load user profile from Firestore:', err);
      if (auth.currentUser?.uid === user.uid) {
        setProfile(null);
        setProfileError('PROFILE_SYNC_FAILED');
      }
    }
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthReady(false);
      setProfile(null);
      setProfileError(null);
      setFirebaseUser(user);
      if (!user) {
        setAuthReady(true);
        return;
      }
      await loadProfileForUser(user);
      if (auth.currentUser?.uid === user.uid) {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [loadProfileForUser]);

  const isBootstrappedOwner = Boolean(
    firebaseUser?.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase(),
  );

  // Never grant admin privileges when profile failed to load unless verified bootstrapped owner
  const isSuperAdmin =
    isBootstrappedOwner ||
    Boolean(profile && profile.uid === firebaseUser?.uid && profile.status === 'ACTIVE' && profile.role === 'SUPER_ADMIN');

  const isAdmin =
    isSuperAdmin ||
    Boolean(profile && profile.uid === firebaseUser?.uid && profile.status === 'ACTIVE' && profile.role === 'ADMIN');

  const effectiveRole: UserRole | undefined =
    profile && profile.uid === firebaseUser?.uid && profile.status === 'ACTIVE'
      ? profile.role
      : isBootstrappedOwner
        ? 'SUPER_ADMIN'
        : undefined;

  const workspaces =
    authReady && firebaseUser && (isBootstrappedOwner || (profile?.uid === firebaseUser.uid && profile.status === 'ACTIVE'))
      ? allowedWorkspaces(effectiveRole, isAdmin)
      : [];

  const defaultWorkspace =
    firebaseUser && (isBootstrappedOwner || (profile?.uid === firebaseUser.uid && profile.status === 'ACTIVE'))
      ? defaultWorkspaceForRole(effectiveRole, isAdmin)
      : '/dashboard';

  const signInGoogle = async () => {
    const cred = await signInWithGoogle();
    return cred.user;
  };

  const signInEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return cred.user;
  };

  const registerEmail = async (name: string, email: string, password: string, lang: LanguageCode) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Verification email may fail in restricted sandboxes; user can resend later
    }
    const now = new Date().toISOString();
    const role: UserRole =
      cred.user.emailVerified &&
      cred.user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
        ? 'SUPER_ADMIN'
        : 'USER';
    const nextProfile: UserProfile = {
      uid: cred.user.uid,
      email: cred.user.email || email.trim(),
      displayName: name.trim(),
      photoURL: '',
      role,
      status: 'ACTIVE',
      language: lang,
      country: '',
      bio: '',
      githubUrl: '',
      skills: [],
      createdAt: now,
      updatedAt: now,
    };
    try {
      const ref = doc(db, 'users', cred.user.uid);
      const saved = await runTransaction(db, async (tx) => {
        const existing = await tx.get(ref);
        if (!existing.exists()) {
          tx.set(ref, nextProfile);
          return nextProfile;
        }
        const patch = { displayName: name.trim(), language: lang, updatedAt: now };
        tx.update(ref, patch);
        return { ...(existing.data() as UserProfile), ...patch };
      });
      if (auth.currentUser?.uid === cred.user.uid) {
        setProfile(saved);
        setProfileError(null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${cred.user.uid}`);
    }
    return cred.user;
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerification = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const signOutUser = async () => {
    await logOut();
    setProfile(null);
    setProfileError(null);
  };

  const refreshProfile = async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload().catch(() => {});
      await loadProfileForUser(auth.currentUser);
    }
  };

  const getIdToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  };

  const updateUserProfile = async (
    patch: Partial<
      Pick<
        UserProfile,
        | 'displayName'
        | 'photoURL'
        | 'country'
        | 'city'
        | 'username'
        | 'bio'
        | 'githubUrl'
        | 'telegram'
        | 'linkedin'
        | 'portfolioUrl'
        | 'skills'
        | 'publicProfileSettings'
        | 'language'
      >
    >,
  ): Promise<{ ok: boolean; warning?: string }> => {
    if (!firebaseUser) return { ok: false };
    const now = new Date().toISOString();

    // Separate fields currently accepted by firestore.rules isValidUser
    const corePatch: Record<string, unknown> = { updatedAt: now };
    if (patch.displayName !== undefined) corePatch.displayName = patch.displayName.trim().slice(0, 120);
    if (patch.photoURL !== undefined) corePatch.photoURL = patch.photoURL.trim().slice(0, 500);
    if (patch.language !== undefined) corePatch.language = patch.language;
    if (patch.country !== undefined) corePatch.country = patch.country.trim().slice(0, 80);
    if (patch.bio !== undefined) corePatch.bio = patch.bio.trim().slice(0, 500);
    if (patch.githubUrl !== undefined) corePatch.githubUrl = patch.githubUrl.trim().slice(0, 300);
    if (patch.skills !== undefined) corePatch.skills = patch.skills.slice(0, 15);

    const extPatch: Partial<UserProfile> = {
      username: patch.username ?? profile?.username ?? '',
      city: patch.city ?? profile?.city ?? '',
      telegram: patch.telegram ?? profile?.telegram ?? '',
      linkedin: patch.linkedin ?? profile?.linkedin ?? '',
      portfolioUrl: patch.portfolioUrl ?? profile?.portfolioUrl ?? '',
      publicProfileSettings: patch.publicProfileSettings ?? profile?.publicProfileSettings,
    };

    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), corePatch);
      if (patch.displayName) {
        await updateProfile(firebaseUser, { displayName: patch.displayName.trim().slice(0, 120) }).catch(() => {});
      }
      saveExtendedProfile(firebaseUser.uid, extPatch);
      setProfile((prev) => (prev ? { ...prev, ...corePatch, ...extPatch } : prev));
      setProfileError(null);
      return { ok: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        profileError,
        authReady,
        isAdmin,
        isSuperAdmin,
        workspaces,
        defaultWorkspace,
        signInGoogle,
        signInEmail,
        registerEmail,
        resetPassword,
        resendVerification,
        signOutUser,
        refreshProfile,
        getIdToken,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
