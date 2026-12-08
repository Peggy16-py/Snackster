import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {KEYS} from "../storage/storage";
import AsyncStorage from "@react-native-async-storage/async-storage";

const FOLLOW_UP_DELAY_MS = 20 * 60 * 1000; // 20 minutes

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('follow-up', {
      name: 'Meal follow-ups',
      importance: Notifications.AndroidImportance.HIGH,
      sound: true,
    });
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

const EVENT_LABELS = { meal: 'Main Meal', snack: 'Snack', drink: 'Drink', other: 'Eating event', nothing: 'Check-in' };

export async function scheduleFollowUpNotification(eventId, eventType) {
  try {
    const label = EVENT_LABELS[eventType] ?? 'Eating event';
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'How did that go? 🍽',
        body: `Your 20-min follow-up for "${label}" is ready.`,
        data: { eventId, screen: 'PostMealCheckin' },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: FOLLOW_UP_DELAY_MS / 1000,
      },
    });
    return id;
  } catch {
    return null;
  }
}

export async function scheduleDailyNotifiations() {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Good afternoon!',
        body: 'Make sure to log any meals/snacks you\'ve had so far!',
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 2 + 12, // 2pm
        minute: 0,
      },
    });
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Good evening!',
        body: 'Make sure to log any meals/snacks you\'ve had today!',
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 9 + 12, // 9pm
        minute: 0,
      },
    })
    await AsyncStorage.setItem(KEYS.REMINDERS_SCHEDULED, "true");
    console.log("scheduled daily notifs");
    return true;
  } catch {
    console.log("error scheduling daily push notifs");
    return false;
  }
}

export async function cancelNotification(notificationId) {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {}
}

/* usage:
curl --location 'https://exp.host/--/api/v2/push/send' \
--header 'Content-Type: application/json' \
--data '{
  "to": "ExponentPushToken[---]",
  "title":"Good afternoon!",
  "body": "Make sure to log any meals/snacks you'\''ve had so far!",
}'
 */
// Remote push tokens need your own EAS project. Returns null when unavailable
// (e.g. in Expo Go without an EAS projectId) so onboarding is never blocked.
export async function getPushToken() {
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
  if (!projectId) return null;
  try {
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return token.data;
  } catch {
    return null;
  }
}
