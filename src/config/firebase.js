import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence, getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const FIREBASE_CONFIG = {
  apiKey:            process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain:        process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId:         process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:     process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId:             process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const IS_FIREBASE_CONFIGURED =
  !!FIREBASE_CONFIG.apiKey && !!FIREBASE_CONFIG.projectId;

let _app = null;
let _auth = null;
let _db = null;

export function getFirebaseApp() {
  if (!IS_FIREBASE_CONFIGURED) return null;
  if (_app) return _app;
  try {
    _app = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);
    return _app;
  } catch (e) {
    console.warn('Firebase init error:', e);
    return null;
  }
}

export function getFirebaseAuth() {
  if (!IS_FIREBASE_CONFIGURED) return null;
  if (_auth) return _auth;
  const app = getFirebaseApp();
  if (!app) return null;
  try {
    _auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
    return _auth;
  } catch (e) {
    try { return getAuth(app); } catch { return null; }
  }
}

export function getFirebaseDB() {
  if (!IS_FIREBASE_CONFIGURED) return null;
  if (_db) return _db;
  const app = getFirebaseApp();
  if (!app) return null;
  try {
    _db = getFirestore(app);
    return _db;
  } catch (e) {
    console.warn('Firestore init error:', e);
    return null;
  }
}
