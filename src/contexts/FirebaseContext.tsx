import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  AyahProgressRecord,
  BookmarkItem,
  KhatmPlanState,
  LastReadPosition,
  LearningPath,
  UserSettings,
} from '../types/quran';

export interface CloudProgressPayload {
  settings: UserSettings;
  learningPath: LearningPath;
  khatmPlan: KhatmPlanState;
  lastRead: LastReadPosition | null;
  ayahProgress: Record<string, AyahProgressRecord>;
  bookmarks: BookmarkItem[];
  trophiesEarnedCount: number;
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  lastSyncedAt: number | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  loadCloudState: (uid: string) => Promise<Partial<CloudProgressPayload> | null>;
  saveCloudState: (payload: CloudProgressPayload) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function sanitizeBookmarksForFirestore(items: BookmarkItem[]): BookmarkItem[] {
  return items.slice(0, 200).map((b) => ({
    key: String(b.key).slice(0, 32),
    surahNumber: Math.round(b.surahNumber),
    surahName: String(b.surahName).slice(0, 100),
    arabicSurahName: String(b.arabicSurahName).slice(0, 100),
    ayahNumber: Math.round(b.ayahNumber),
    arabicText: String(b.arabicText).slice(0, 2000),
    translationPreview: String(b.translationPreview || '').slice(0, 2000),
    tag: b.tag,
    note: String(b.note || '').slice(0, 500),
    createdAt: Math.round(b.createdAt || Date.now()),
  }));
}

function sanitizeAyahProgressForFirestore(
  map: Record<string, AyahProgressRecord>
): Record<string, AyahProgressRecord> {
  const entries = Object.entries(map).slice(0, 1000);
  const out: Record<string, AyahProgressRecord> = {};
  for (const [k, rec] of entries) {
    out[k.slice(0, 24)] = {
      key: String(rec.key).slice(0, 24),
      surahNumber: Math.round(rec.surahNumber),
      ayahNumber: Math.round(rec.ayahNumber),
      strength: rec.strength,
      intervalDays: Number(rec.intervalDays || 1),
      easeFactor: Number(rec.easeFactor || 2.5),
      slipUps: Math.round(rec.slipUps || 0),
      missedWords: (rec.missedWords || []).slice(0, 20).map((w) => String(w).slice(0, 64)),
      lastReviewedAt: Math.round(rec.lastReviewedAt || Date.now()),
      nextReviewAt: Math.round(rec.nextReviewAt || Date.now()),
    };
  }
  return out;
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  const privateExistsRef = useRef<Record<string, boolean>>({});
  const publicExistsRef = useRef<Record<string, boolean>>({});
  const lastPayloadHashRef = useRef<string>('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setSyncStatus('idle');
        lastPayloadHashRef.current = '';
      }
    });
    return unsub;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Sign-in was cancelled before completion.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Browser blocked the sign-in popup. Please allow popups for this site and try again.');
      } else {
        setAuthError('Unable to complete Google Sign-In right now. Local progress remains saved on this device.');
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
      setSyncStatus('idle');
    } catch {
      setAuthError('Could not sign out cleanly. Please retry.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const loadCloudState = useCallback(async (uid: string): Promise<Partial<CloudProgressPayload> | null> => {
    const privatePath = `users/${uid}/private/state`;
    const publicPath = `users/${uid}/profile/public`;
    try {
      const [privSnap, pubSnap] = await Promise.all([
        getDoc(doc(db, 'users', uid, 'private', 'state')),
        getDoc(doc(db, 'users', uid, 'profile', 'public')),
      ]);
      privateExistsRef.current[uid] = privSnap.exists();
      publicExistsRef.current[uid] = pubSnap.exists();

      if (!privSnap.exists()) {
        return null;
      }
      const data = privSnap.data();
      return {
        settings: data.settings as UserSettings | undefined,
        learningPath: data.learningPath as LearningPath | undefined,
        khatmPlan: data.khatmPlan as KhatmPlanState | undefined,
        lastRead: (data.lastRead as LastReadPosition | null | undefined) ?? null,
        ayahProgress: data.ayahProgress as Record<string, AyahProgressRecord> | undefined,
        bookmarks: data.bookmarks as BookmarkItem[] | undefined,
      };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.GET, privatePath || publicPath);
      } catch {
        setSyncStatus('error');
      }
      return null;
    }
  }, []);

  const saveCloudState = useCallback(
    async (payload: CloudProgressPayload) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) {
        return;
      }
      const uid = currentUser.uid;
      const hash = JSON.stringify(payload);
      if (hash === lastPayloadHashRef.current) {
        return;
      }

      setSyncStatus('syncing');
      const privatePath = `users/${uid}/private/state`;
      const publicPath = `users/${uid}/profile/public`;
      const privateRef = doc(db, 'users', uid, 'private', 'state');
      const publicRef = doc(db, 'users', uid, 'profile', 'public');

      const sanitizedSettings: UserSettings = {
        uiLanguage: payload.settings.uiLanguage === 'ar' ? 'ar' : 'en',
        darkMode: Boolean(payload.settings.darkMode),
        translationCode: payload.settings.translationCode,
        showTransliteration: Boolean(payload.settings.showTransliteration),
        audioOnlyCues: Boolean(payload.settings.audioOnlyCues),
        arabicFontSize: Math.max(18, Math.min(56, Math.round(payload.settings.arabicFontSize))),
      };

      const sanitizedKhatm: KhatmPlanState = {
        targetDays: Math.max(1, Math.min(3650, Math.round(payload.khatmPlan.targetDays))),
        pagesCompleted: Math.max(0, Math.min(604, Math.round(payload.khatmPlan.pagesCompleted))),
        daysElapsed: Math.max(0, Math.min(5000, Math.round(payload.khatmPlan.daysElapsed))),
        missedDays: Math.max(0, Math.min(5000, Math.round(payload.khatmPlan.missedDays))),
        groupName: String(payload.khatmPlan.groupName || 'Family Khatm Circle').slice(0, 120),
        groupPagesTotal: Math.max(0, Math.min(100000, Math.round(payload.khatmPlan.groupPagesTotal))),
      };

      const sanitizedLastRead = payload.lastRead
        ? {
            surahNumber: Math.max(1, Math.min(114, Math.round(payload.lastRead.surahNumber))),
            ayahNumber: Math.max(1, Math.min(286, Math.round(payload.lastRead.ayahNumber))),
            page: Math.max(1, Math.min(604, Math.round(payload.lastRead.page))),
            updatedAt: Math.round(payload.lastRead.updatedAt || Date.now()),
          }
        : null;

      const sanitizedBookmarks = sanitizeBookmarksForFirestore(payload.bookmarks);
      const sanitizedAyahProgress = sanitizeAyahProgressForFirestore(payload.ayahProgress);

      try {
        if (privateExistsRef.current[uid] === undefined) {
          const snap = await getDoc(privateRef);
          privateExistsRef.current[uid] = snap.exists();
        }
        if (publicExistsRef.current[uid] === undefined) {
          const pubSnap = await getDoc(publicRef);
          publicExistsRef.current[uid] = pubSnap.exists();
        }

        if (privateExistsRef.current[uid]) {
          await updateDoc(privateRef, {
            email: (currentUser.email || '').slice(0, 254),
            settings: sanitizedSettings,
            learningPath: payload.learningPath,
            khatmPlan: sanitizedKhatm,
            lastRead: sanitizedLastRead,
            ayahProgress: sanitizedAyahProgress,
            bookmarks: sanitizedBookmarks,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(privateRef, {
            ownerId: uid,
            email: (currentUser.email || '').slice(0, 254),
            settings: sanitizedSettings,
            learningPath: payload.learningPath,
            khatmPlan: sanitizedKhatm,
            lastRead: sanitizedLastRead,
            ayahProgress: sanitizedAyahProgress,
            bookmarks: sanitizedBookmarks,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          privateExistsRef.current[uid] = true;
        }

        const displayName = (currentUser.displayName || currentUser.email || 'Hafizni Learner').slice(0, 120);
        const photoURL = currentUser.photoURL ? currentUser.photoURL.slice(0, 512) : undefined;

        if (publicExistsRef.current[uid]) {
          await updateDoc(publicRef, {
            displayName,
            ...(photoURL ? { photoURL } : {}),
            learningPath: payload.learningPath,
            trophiesEarnedCount: Math.max(0, Math.min(50, Math.round(payload.trophiesEarnedCount))),
            khatmPagesCompleted: sanitizedKhatm.pagesCompleted,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(publicRef, {
            ownerId: uid,
            displayName,
            ...(photoURL ? { photoURL } : {}),
            learningPath: payload.learningPath,
            trophiesEarnedCount: Math.max(0, Math.min(50, Math.round(payload.trophiesEarnedCount))),
            khatmPagesCompleted: sanitizedKhatm.pagesCompleted,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          publicExistsRef.current[uid] = true;
        }

        lastPayloadHashRef.current = hash;
        setSyncStatus('synced');
        setLastSyncedAt(Date.now());
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, `${privatePath} | ${publicPath}`);
        } catch {
          setSyncStatus('error');
        }
      }
    },
    []
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        authBusy,
        authError,
        syncStatus,
        lastSyncedAt,
        signInWithGoogle,
        signOutUser,
        loadCloudState,
        saveCloudState,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
