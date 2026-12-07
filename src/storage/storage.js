import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  syncProfileToFirebase,
  syncEventToFirebase,
  bulkSyncEventsToFirebase,
  deleteEventFromFirebase,
  deleteUserDataFromFirebase,
  isFirebaseReady,
} from '../services/firebaseService';

export const KEYS = {
  PROFILE: 'snackster_profile',
  EVENTS: 'snackster_events',
  EMA: 'snackster_ema',
  ONBOARDING_DONE: 'snackster_onboarding_done',
  FIREBASE_SYNCED: 'snackster_firebase_synced',
  PENDING_EVENTS: 'snackster_pending_events',
  PENDING_PROFILE: 'snackster_pending_profile',
  SLEEP_ASKED: 'snackster_sleep_asked',
  REMINDERS_SCHEDULED: 'snackster_notifs_sched',
};

// ── Safe JSON parsing ───────────────────────────────────────────────
function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.warn('[Snackster] Corrupted AsyncStorage data, using fallback:', e.message);
    return fallback;
  }
}

// ── Offline retry queue ─────────────────────────────────────────────
async function enqueuePendingEventId(eventId) {
  try {
    const raw = await AsyncStorage.getItem(KEYS.PENDING_EVENTS);
    const ids = safeParse(raw, []);
    if (!ids.includes(eventId)) {
      ids.push(eventId);
      await AsyncStorage.setItem(KEYS.PENDING_EVENTS, JSON.stringify(ids));
    }
  } catch (e) {
    console.warn('[Snackster] enqueuePendingEventId failed:', e.message);
  }
}

async function removePendingEventId(eventId) {
  try {
    const raw = await AsyncStorage.getItem(KEYS.PENDING_EVENTS);
    const ids = safeParse(raw, []).filter((id) => id !== eventId);
    await AsyncStorage.setItem(KEYS.PENDING_EVENTS, JSON.stringify(ids));
  } catch (e) {
    console.warn('[Snackster] removePendingEventId failed:', e.message);
  }
}

async function syncEventWithQueue(event) {
  if (!isFirebaseReady()) {
    await enqueuePendingEventId(event.id);
    return;
  }
  try {
    await syncEventToFirebase(event);
    await removePendingEventId(event.id);
  } catch (e) {
    console.warn('[Snackster] syncEventWithQueue failed, queuing:', e.message);
    await enqueuePendingEventId(event.id);
  }
}

export async function flushPendingSyncs() {
  if (!isFirebaseReady()) return;
  try {
    const raw = await AsyncStorage.getItem(KEYS.PENDING_EVENTS);
    const pendingIds = safeParse(raw, []);
    if (pendingIds.length) {
      const events = await getEvents();
      const toSync = events.filter((e) => pendingIds.includes(e.id));
      if (toSync.length) {
        await bulkSyncEventsToFirebase(toSync);
        await AsyncStorage.setItem(KEYS.PENDING_EVENTS, JSON.stringify([]));
      }
    }
    const pendingProfile = await AsyncStorage.getItem(KEYS.PENDING_PROFILE);
    if (pendingProfile === 'true') {
      const profile = await getProfile();
      if (profile) {
        await syncProfileToFirebase(profile);
        await AsyncStorage.setItem(KEYS.PENDING_PROFILE, 'false');
      }
    }
  } catch (e) {
    console.warn('[Snackster] flushPendingSyncs failed:', e.message);
  }
}

// ── Profile ─────────────────────────────────────────────────────────
export async function saveProfile(data) {
  await AsyncStorage.setItem(KEYS.PROFILE, JSON.stringify(data));
  if (isFirebaseReady()) {
    try {
      await syncProfileToFirebase(data);
    } catch (e) {
      console.warn('[Snackster] Profile sync failed, queuing:', e.message);
      await AsyncStorage.setItem(KEYS.PENDING_PROFILE, 'true');
    }
  } else {
    await AsyncStorage.setItem(KEYS.PENDING_PROFILE, 'true');
  }
}

export async function getProfile() {
  const raw = await AsyncStorage.getItem(KEYS.PROFILE);
  return safeParse(raw, null);
}

export async function setOnboardingDone() {
  await AsyncStorage.setItem(KEYS.ONBOARDING_DONE, 'true');
}

export async function isOnboardingDone() {
  return (await AsyncStorage.getItem(KEYS.ONBOARDING_DONE)) === 'true';
}

// ── Events ──────────────────────────────────────────────────────────
export async function saveEvent(event) {
  const events = await getEvents();
  if (events.some((e) => e.id === event.id)) return; // idempotent guard against duplicates
  events.unshift(event);
  await AsyncStorage.setItem(KEYS.EVENTS, JSON.stringify(events));
  syncEventWithQueue(event); // fire-and-forget, but failures are queued
}

export async function getEvents() {
  const raw = await AsyncStorage.getItem(KEYS.EVENTS);
  return safeParse(raw, []);
}

export async function updateEvent(id, updates) {
  const events = await getEvents();
  const idx = events.findIndex((e) => e.id === id);
  if (idx === -1) {
    console.warn('[Snackster] updateEvent: event not found, persisting as new event:', id);
    const fallback = { id, ...updates, timestamp: updates.timestamp || new Date().toISOString() };
    events.unshift(fallback);
    await AsyncStorage.setItem(KEYS.EVENTS, JSON.stringify(events));
    syncEventWithQueue(fallback);
    return fallback;
  }
  events[idx] = { ...events[idx], ...updates };
  await AsyncStorage.setItem(KEYS.EVENTS, JSON.stringify(events));
  syncEventWithQueue(events[idx]);
  return events[idx];
}

export async function deleteEvent(id) {
  const events = await getEvents();
  const filtered = events.filter((e) => e.id !== id);
  await AsyncStorage.setItem(KEYS.EVENTS, JSON.stringify(filtered));
  if (isFirebaseReady()) {
    try { await deleteEventFromFirebase(id); } catch (e) {
      console.warn('[Snackster] Firebase delete failed:', e.message);
    }
  }
}

// ── EMA ─────────────────────────────────────────────────────────────
export async function saveEMA(response) {
  const raw = await AsyncStorage.getItem(KEYS.EMA);
  const arr = safeParse(raw, []);
  arr.unshift(response);
  await AsyncStorage.setItem(KEYS.EMA, JSON.stringify(arr));
}

export async function getEMAs() {
  const raw = await AsyncStorage.getItem(KEYS.EMA);
  return safeParse(raw, []);
}

// ── Initial sync on app start ───────────────────────────────────────
export async function performInitialFirebaseSync() {
  if (!isFirebaseReady()) return;
  const alreadySynced = await AsyncStorage.getItem(KEYS.FIREBASE_SYNCED);
  if (!alreadySynced) {
    const [profile, events] = await Promise.all([getProfile(), getEvents()]);
    if (profile) {
      try { await syncProfileToFirebase(profile); } catch (e) {
        console.warn('[Snackster] Initial profile sync failed:', e.message);
      }
    }
    if (events.length) {
      try { await bulkSyncEventsToFirebase(events); } catch (e) {
        console.warn('[Snackster] Initial events sync failed:', e.message);
      }
    }
    await AsyncStorage.setItem(KEYS.FIREBASE_SYNCED, 'true');
  }
  // Always try to flush any queued pending syncs from previous sessions
  await flushPendingSyncs();
}

export async function clearAllData() {
  if (isFirebaseReady()) {
    await deleteUserDataFromFirebase();
  }
  await AsyncStorage.multiRemove(Object.values(KEYS));
}

// ── Streak ──────────────────────────────────────────────────────────
export async function getStreak() {
  const events = await getEvents();
  if (!events.length) return 0;
  const days = [...new Set(events.map((e) => new Date(e.timestamp).toDateString()))];
  const today = new Date().toDateString();
  if (!days.includes(today)) return 0;
  let streak = 1;
  const check = new Date();
  check.setDate(check.getDate() - 1);
  while (days.includes(check.toDateString())) {
    streak++;
    check.setDate(check.getDate() - 1);
  }
  return streak;
}
