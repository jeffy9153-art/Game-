import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  createDefaultProfile,
  FlashlightSkinId,
  LeaderboardEntry,
  MIN_LEADERBOARD_TIME_SEC,
  PlayerProfile,
  sanitizeDisplayName,
} from '../game/progression';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup Firestore connectivity probe
export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function signInWithGoogle(): Promise<User | null> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutPlayer(): Promise<void> {
  await signOut(auth);
}

export async function loadCloudUserProfile(uid: string): Promise<PlayerProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    const base = createDefaultProfile();
    const validSkins = Array.isArray(d.ownedSkins)
      ? (d.ownedSkins.filter((s) =>
          ['classic', 'petromaks', 'tactical', 'emerald', 'crimson'].includes(String(s)),
        ) as FlashlightSkinId[])
      : ['classic' as FlashlightSkinId];
    return {
      coins: typeof d.coins === 'number' ? Math.max(0, Math.min(999999, Math.round(d.coins))) : 0,
      ownedSkins: validSkins.length > 0 ? validSkins.slice(0, 5) : ['classic'],
      equippedSkinId: ['classic', 'petromaks', 'tactical', 'emerald', 'crimson'].includes(
        String(d.equippedSkinId),
      )
        ? (d.equippedSkinId as FlashlightSkinId)
        : base.equippedSkinId,
      flashlightLevel:
        typeof d.flashlightLevel === 'number' ? Math.max(1, Math.min(4, Math.round(d.flashlightLevel))) : 1,
      staminaLevel:
        typeof d.staminaLevel === 'number' ? Math.max(1, Math.min(4, Math.round(d.staminaLevel))) : 1,
      dailyStreak: typeof d.dailyStreak === 'number' ? Math.max(0, Math.min(7, Math.round(d.dailyStreak))) : 0,
      lastDailyClaimDate: typeof d.lastDailyClaimDate === 'string' ? d.lastDailyClaimDate.slice(0, 10) : '',
      bestTimeSec: typeof d.bestTimeSec === 'number' && d.bestTimeSec >= 18 ? d.bestTimeSec : null,
      totalRuns: typeof d.totalRuns === 'number' ? Math.max(0, Math.round(d.totalRuns)) : 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudUserProfile(uid: string, profile: PlayerProfile): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    const payload = {
      uid,
      coins: Math.max(0, Math.min(999999, Math.round(profile.coins))),
      ownedSkins: profile.ownedSkins.slice(0, 5),
      equippedSkinId: profile.equippedSkinId,
      flashlightLevel: Math.max(1, Math.min(4, Math.round(profile.flashlightLevel))),
      staminaLevel: Math.max(1, Math.min(4, Math.round(profile.staminaLevel))),
      dailyStreak: Math.max(0, Math.min(7, Math.round(profile.dailyStreak))),
      lastDailyClaimDate: profile.lastDailyClaimDate.slice(0, 10),
      bestTimeSec:
        profile.bestTimeSec !== null && profile.bestTimeSec >= 18
          ? Math.min(3600, Math.round(profile.bestTimeSec * 10) / 10)
          : 0,
      totalRuns: Math.max(0, Math.min(1000000, Math.round(profile.totalRuns))),
      updatedAt: serverTimestamp(),
    };

    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          ...payload,
          createdAt: snap.data().createdAt,
        },
        { merge: true },
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchGlobalLeaderboard(): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    const q = query(collection(db, path), orderBy('clearTimeSec', 'asc'), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        uid: String(d.uid ?? docSnap.id),
        displayName: sanitizeDisplayName(String(d.displayName ?? 'Pemain')),
        clearTimeSec: typeof d.clearTimeSec === 'number' ? d.clearTimeSec : 999,
        equippedSkinId: ['classic', 'petromaks', 'tactical', 'emerald', 'crimson'].includes(
          String(d.equippedSkinId),
        )
          ? (d.equippedSkinId as FlashlightSkinId)
          : 'classic',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitLeaderboardRecord(params: {
  uid: string;
  displayName: string;
  clearTimeSec: number;
  equippedSkinId: FlashlightSkinId;
}): Promise<boolean> {
  if (!auth.currentUser || auth.currentUser.uid !== params.uid) return false;
  const roundedTime = Math.round(params.clearTimeSec * 10) / 10;
  if (roundedTime < MIN_LEADERBOARD_TIME_SEC || roundedTime > 3600) return false;

  const path = `leaderboard/${params.uid}`;
  try {
    const ref = doc(db, 'leaderboard', params.uid);
    const snap = await getDoc(ref);
    const safeName = sanitizeDisplayName(params.displayName);

    if (snap.exists()) {
      const prevTime = Number(snap.data().clearTimeSec ?? 9999);
      if (roundedTime > prevTime) {
        return false; // Keep player's existing faster record
      }
      await setDoc(
        ref,
        {
          uid: params.uid,
          displayName: safeName,
          clearTimeSec: roundedTime,
          equippedSkinId: params.equippedSkinId,
          createdAt: snap.data().createdAt,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      return true;
    }

    await setDoc(ref, {
      uid: params.uid,
      displayName: safeName,
      clearTimeSec: roundedTime,
      equippedSkinId: params.equippedSkinId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
