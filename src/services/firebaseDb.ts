import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import firebaseBlueprint from '../../firebase-blueprint.json';
import type {
  ApprovalItemEntity,
  BrandDealEntity,
  InviteEntity,
  RadioPitchEntity,
  RoyaltyStatementEntity,
  SocialPostEntity,
  TaskEntity,
  TrackEntity,
} from '../types/models';

const FIRESTORE_DATABASE_ID =
  ('firestoreDatabaseId' in firebaseConfig && typeof firebaseConfig.firestoreDatabaseId === 'string'
    ? firebaseConfig.firestoreDatabaseId
    : '') || firebaseBlueprint.databaseId;

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, FIRESTORE_DATABASE_ID);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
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
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<{ ok: boolean; offline: boolean; message: string }> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true, offline: false, message: 'Connected to Firestore' };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline') || msg.includes('unavailable')) {
      console.error('Please check your Firebase configuration.');
      return { ok: false, offline: true, message: 'Firestore client appears offline. Check project configuration.' };
    }
    // Permission denied proves Firestore responded over the network while enforcing rules.
    return { ok: true, offline: false, message: 'Connected to Firestore (rules active)' };
  }
}

export interface LukuluCloudSnapshot {
  tracks: TrackEntity[];
  tasks: TaskEntity[];
  invites: InviteEntity[];
  radioPitches: RadioPitchEntity[];
  brandDeals: BrandDealEntity[];
  socialPosts: SocialPostEntity[];
  royaltyStatements: RoyaltyStatementEntity[];
  approvals: ApprovalItemEntity[];
  activePreset?: string;
  linkedEmails?: string[];
}

export interface CloudSyncSummary {
  pushedCount: number;
  updatedAtIso: string;
  databaseId: string;
}

function sanitizeDocId(raw: string, fallbackPrefix: string, index: number): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}_${index}`;
}

function clip(value: string | undefined | null, maxLen: number): string {
  if (!value) return '';
  return String(value).slice(0, maxLen);
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

async function upsertSubcollection(
  uid: string,
  subcollectionName: string,
  items: Array<{ id: string; data: Record<string, unknown> }>
): Promise<number> {
  if (items.length === 0) return 0;
  const colPath = `users/${uid}/${subcollectionName}`;
  const colRef = collection(db, 'users', uid, subcollectionName);

  // Fetch existing doc IDs & createdAt timestamps in one bounded read to preserve immutability
  const existingMap = new Map<string, Timestamp>();
  try {
    const existingSnap = await getDocs(query(colRef, limit(500)));
    for (const d of existingSnap.docs) {
      const createdAt = d.data().createdAt;
      if (createdAt instanceof Timestamp) {
        existingMap.set(d.id, createdAt);
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }

  let written = 0;
  const BATCH_SIZE = 350;
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const slice = items.slice(i, i + BATCH_SIZE);
    const batch = writeBatch(db);
    for (const item of slice) {
      const docRef = doc(db, 'users', uid, subcollectionName, item.id);
      const existingCreatedAt = existingMap.get(item.id);
      if (existingCreatedAt) {
        batch.update(docRef, {
          ...item.data,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(docRef, {
          ownerId: uid,
          ...item.data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      written += 1;
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, colPath);
    }
  }
  return written;
}

export async function pushLukuluSnapshotToFirestore(
  snapshot: LukuluCloudSnapshot
): Promise<CloudSyncSummary> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google Workspace first to sync your label data to Firebase.');
  }
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const activePreset = clip(snapshot.activePreset || 'Overview', 48);
  const linkedEmails = (snapshot.linkedEmails || [])
    .map((e) => clip(e, 254))
    .filter(Boolean)
    .slice(0, 10);

  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      await updateDoc(userRef, {
        displayName: clip(user.displayName || user.email || 'Lukulu Operator', 120),
        activePreset,
        linkedEmails,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        ownerId: uid,
        email: clip(user.email || '', 254),
        displayName: clip(user.displayName || user.email || 'Lukulu Operator', 120),
        activePreset,
        linkedEmails,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  // Cap per-sync batch sizes to keep cloud reads/writes fast and within free-tier quotas
  let pushedCount = 0;
  pushedCount += await upsertSubcollection(
    uid,
    'tracks',
    snapshot.tracks.slice(0, 200).map((t, i) => ({
      id: sanitizeDocId(t.id, 'track', i),
      data: {
        title: clip(t.title, 200),
        artist: clip(t.artist, 200),
        isrc: clip(t.isrc, 32),
        upc: clip(t.upc, 32),
        releaseDate: clip(t.releaseDate, 32),
        genre: clip(t.genre, 80),
        stage: clip(t.stage, 64),
        notes: clip(t.notes, 2000),
      },
    }))
  );

  pushedCount += await upsertSubcollection(
    uid,
    'tasks',
    snapshot.tasks.slice(0, 200).map((t, i) => ({
      id: sanitizeDocId(t.id, 'task', i),
      data: {
        title: clip(t.title, 240),
        date: clip(t.date, 32),
        status: clip(t.status, 32),
        owner: clip(t.owner, 120),
        source: clip(t.source, 120),
        notes: clip(t.notes, 2000),
        trackId: clip(t.trackId, 128),
        organization: clip(t.organization, 120),
        generated: Boolean(t.generated),
      },
    }))
  );

  pushedCount += await upsertSubcollection(
    uid,
    'invites',
    snapshot.invites.slice(0, 200).map((inv, i) => ({
      id: sanitizeDocId(inv.id, 'invite', i),
      data: {
        name: clip(inv.name, 160),
        platform: clip(inv.platform, 80),
        dateInvited: clip(inv.dateInvited, 32),
        source: clip(inv.source, 120),
        notes: clip(inv.notes, 1000),
        status: clip(inv.status, 48),
      },
    }))
  );

  pushedCount += await upsertSubcollection(
    uid,
    'radioPitches',
    snapshot.radioPitches.slice(0, 200).map((p, i) => ({
      id: sanitizeDocId(p.id, 'pitch', i),
      data: {
        track: clip(p.track, 200),
        outlet: clip(p.outlet, 160),
        recipientEmail: clip(p.recipientEmail, 254),
        status: clip(p.status, 48),
        followUpDate: clip(p.followUpDate, 32),
        notes: clip(p.notes, 1500),
      },
    }))
  );

  pushedCount += await upsertSubcollection(
    uid,
    'brandDeals',
    snapshot.brandDeals.slice(0, 100).map((d, i) => ({
      id: sanitizeDocId(d.id, 'deal', i),
      data: {
        brand: clip(d.brand, 160),
        description: clip(d.description, 1000),
        status: clip(d.status, 64),
        actionNote: clip(d.actionNote, 1000),
        atRisk: Boolean(d.atRisk),
      },
    }))
  );

  pushedCount += await upsertSubcollection(
    uid,
    'socialPosts',
    snapshot.socialPosts.slice(0, 150).map((s, i) => ({
      id: sanitizeDocId(s.id, 'post', i),
      data: {
        publishDate: clip(s.publishDate, 32),
        platform: clip(s.platform, 80),
        format: clip(s.format, 80),
        topic: clip(s.topic, 240),
        copyBlueprint: clip(s.copyBlueprint, 2000),
        completed: Boolean(s.completed),
      },
    }))
  );

  pushedCount += await upsertSubcollection(
    uid,
    'royaltyStatements',
    snapshot.royaltyStatements.slice(0, 100).map((r, i) => ({
      id: sanitizeDocId(r.id, 'royalty', i),
      data: {
        carrier: clip(r.carrier, 160),
        amountLabel: clip(r.amountLabel, 80),
        period: clip(r.period, 80),
        note: clip(r.note, 1000),
        progressPct: clampNumber(r.progressPct, 0, 100),
      },
    }))
  );

  pushedCount += await upsertSubcollection(
    uid,
    'approvals',
    snapshot.approvals.slice(0, 100).map((a, i) => ({
      id: sanitizeDocId(a.id, 'approval', i),
      data: {
        title: clip(a.title, 200),
        area: clip(a.area, 80),
        owner: clip(a.owner, 120),
        dueDate: clip(a.dueDate, 32),
        status: clip(a.status, 48),
      },
    }))
  );

  const metaPath = `users/${uid}/meta/syncState`;
  try {
    const metaRef = doc(db, 'users', uid, 'meta', 'syncState');
    const metaSnap = await getDoc(metaRef);
    const metaFields = {
      lastSyncedByClient: clip('lukulu-hq-web', 80),
      trackCount: clampNumber(snapshot.tracks.length, 0, 50000),
      taskCount: clampNumber(snapshot.tasks.length, 0, 50000),
      inviteCount: clampNumber(snapshot.invites.length, 0, 50000),
      radioPitchCount: clampNumber(snapshot.radioPitches.length, 0, 50000),
      activePreset,
      updatedAt: serverTimestamp(),
    };
    if (metaSnap.exists()) {
      await updateDoc(metaRef, metaFields);
    } else {
      await setDoc(metaRef, {
        ownerId: uid,
        ...metaFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, metaPath);
  }

  return {
    pushedCount,
    updatedAtIso: new Date().toISOString(),
    databaseId: FIRESTORE_DATABASE_ID,
  };
}

export interface CloudSyncStatusMeta {
  trackCount: number;
  taskCount: number;
  inviteCount: number;
  radioPitchCount: number;
  activePreset?: string;
  updatedAtIso: string | null;
}

export async function fetchCloudSyncStatus(): Promise<CloudSyncStatusMeta | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const metaPath = `users/${user.uid}/meta/syncState`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid, 'meta', 'syncState'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const updated = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : null;
    return {
      trackCount: Number(data.trackCount || 0),
      taskCount: Number(data.taskCount || 0),
      inviteCount: Number(data.inviteCount || 0),
      radioPitchCount: Number(data.radioPitchCount || 0),
      activePreset: typeof data.activePreset === 'string' ? data.activePreset : undefined,
      updatedAtIso: updated,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, metaPath);
  }
}
