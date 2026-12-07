import {
  collection, doc, setDoc, getDocs,
  deleteDoc, query, orderBy, serverTimestamp, writeBatch,
} from 'firebase/firestore';
import { signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirebaseAuth, getFirebaseDB, IS_FIREBASE_CONFIGURED } from '../config/firebase';

let _uid = null;
let _authReady = false;
const _authCallbacks = [];

export function initFirebaseAuth() {
  if (!IS_FIREBASE_CONFIGURED) return Promise.resolve(null);

  return new Promise((resolve) => {
    const auth = getFirebaseAuth();
    if (!auth) return resolve(null);

    const timer = setTimeout(() => {
      console.warn('[Snackster] Firebase auth timed out — running in local-only mode');
      resolve(null);
    }, 10_000);

    onAuthStateChanged(auth, async (user) => {
      clearTimeout(timer);
      if (user) {
        _uid = user.uid;
        _authReady = true;
        _authCallbacks.forEach((cb) => cb(_uid));
        resolve(_uid);
      } else {
        try {
          const cred = await signInAnonymously(auth);
          _uid = cred.user.uid;
          _authReady = true;
          _authCallbacks.forEach((cb) => cb(_uid));
          resolve(_uid);
        } catch (e) {
          clearTimeout(timer);
          if (e.code === 'auth/configuration-not-found' || e.code === 'auth/operation-not-allowed') {
            console.warn('[Snackster] Anonymous Auth not enabled.');
          } else {
            console.warn('[Snackster] Firebase anon auth failed:', e.code, e.message);
          }
          resolve(null);
        }
      }
    });
  });
}

export const getUID = () => _uid;
export const isFirebaseReady = () => _authReady && !!_uid;

function userRootDoc() {
  const db = getFirebaseDB();
  if (!db || !_uid) return null;
  return doc(db, 'users', _uid);
}

function userSubDoc(colName, docId) {
  const db = getFirebaseDB();
  if (!db || !_uid) return null;
  return doc(db, 'users', _uid, colName, docId);
}

function userSubCol(colName) {
  const db = getFirebaseDB();
  if (!db || !_uid) return null;
  return collection(db, 'users', _uid, colName);
}

function sanitize(obj) {
  if (Array.isArray(obj)) {
    return obj.map((v) => (v === undefined ? null : sanitize(v)));
  }
  if (obj !== null && typeof obj === 'object' && !(obj instanceof Date)) {
    return Object.fromEntries(
      Object.entries(obj)
        .filter(([, v]) => v !== undefined && !(typeof v === 'number' && isNaN(v)))
        .map(([k, v]) => [k, sanitize(v)])
    );
  }
  return obj;
}

export async function syncProfileToFirebase(profileData) {
  if (!isFirebaseReady()) return;
  try {
    const ref = userRootDoc();
    if (!ref) return;
    await setDoc(ref, sanitize({ profile: profileData, updatedAt: serverTimestamp() }), { merge: true });
  } catch (e) {
    console.warn('[Snackster] Firebase profile sync failed:', e.message);
  }
}

export async function syncEventToFirebase(event) {
  if (!isFirebaseReady()) return;
  try {
    const ref = userSubDoc('events', event.id);
    if (!ref) return;
    await setDoc(ref, sanitize({ ...event, syncedAt: serverTimestamp() }), { merge: true });
  } catch (e) {
    console.warn('[Snackster] Firebase event sync failed:', e.message);
  }
}

export async function fetchEventsFromFirebase() {
  if (!isFirebaseReady()) return null;
  try {
    const col = userSubCol('events');
    if (!col) return null;
    const snap = await getDocs(query(col, orderBy('timestamp', 'desc')));
    return snap.docs.map((d) => d.data());
  } catch (e) {
    console.warn('[Snackster] Firebase fetch events failed:', e.message);
    return null;
  }
}

export async function bulkSyncEventsToFirebase(events) {
  if (!isFirebaseReady() || !events.length) return;
  try {
    const db = getFirebaseDB();
    if (!db) return;
    const batch = writeBatch(db);
    for (const event of events) {
      const ref = doc(db, 'users', _uid, 'events', event.id);
      batch.set(ref, sanitize({ ...event, syncedAt: serverTimestamp() }), { merge: true });
    }
    await batch.commit();
    console.log(`[Snackster] Bulk-synced ${events.length} events to Firebase`);
  } catch (e) {
    console.warn('[Snackster] Firebase bulk sync failed:', e.message);
  }
}

export async function deleteEventFromFirebase(eventId) {
  if (!isFirebaseReady()) return;
  try {
    const ref = userSubDoc('events', eventId);
    if (ref) await deleteDoc(ref);
  } catch (e) {
    console.warn('[Snackster] Firebase delete event failed:', e.message);
  }
}

export async function deleteUserDataFromFirebase() {
  if (!isFirebaseReady()) return;
  try {
    const db = getFirebaseDB();
    if (!db || !_uid) return;
    const batch = writeBatch(db);
    const eventsSnap = await getDocs(collection(db, 'users', _uid, 'events'));
    eventsSnap.docs.forEach((d) => batch.delete(d.ref));
    const emaSnap = await getDocs(collection(db, 'users', _uid, 'ema'));
    emaSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', _uid));
    await batch.commit();
  } catch (e) {
    console.warn('[Snackster] Firebase user data deletion failed:', e.message);
  }
}

export async function syncEMAToFirebase(ema) {
  if (!isFirebaseReady()) return;
  try {
    const ref = userSubDoc('ema', ema.id);
    if (!ref) return;
    await setDoc(ref, sanitize({ ...ema, syncedAt: serverTimestamp() }), { merge: true });
  } catch (e) {
    console.warn('[Snackster] Firebase EMA sync failed:', e.message);
  }
}
