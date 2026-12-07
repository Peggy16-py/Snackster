import AsyncStorage from '@react-native-async-storage/async-storage';

const HEALTH_MANUAL_KEY = 'snackster_health_manual';
const HEALTH_PERMISSION_KEY = 'snackster_health_permission';

export const HEALTHKIT_AVAILABLE = false;

export async function getHealthPermissionStatus() {
  return await AsyncStorage.getItem(HEALTH_PERMISSION_KEY);
}

export async function setHealthPermissionStatus(status) {
  await AsyncStorage.setItem(HEALTH_PERMISSION_KEY, status);
}

export function requestHealthKitPermission() {
  return Promise.resolve({ success: false, reason: 'unavailable' });
}

export function getTodaySteps() { return Promise.resolve(null); }
export function getLatestHeartRate() { return Promise.resolve(null); }
export function getTodayActiveCalories() { return Promise.resolve(null); }
export function getLastNightSleep() { return Promise.resolve(null); }

export async function fetchHealthSnapshot() { return null; }

export async function saveManualHealthData(data) {
  await AsyncStorage.setItem(HEALTH_MANUAL_KEY, JSON.stringify(data));
}

export async function getManualHealthData() {
  const raw = await AsyncStorage.getItem(HEALTH_MANUAL_KEY);
  return raw ? JSON.parse(raw) : { steps: '', heartRate: '', sleepHours: '', activeCalories: '' };
}
