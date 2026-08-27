import { Platform } from "react-native";
import { daysUntil } from "../components/Badge";

const REMINDER_WINDOW_DAYS = 3;
// Local hour (24h) at which the reminder notification fires on the scheduled day.
const REMINDER_HOUR = 9;

// expo-notifications has limited/no support on web in SDK 54 — lazily require
// it only on native platforms so importing this module never crashes the web
// bundle. `Notifications` stays null on web and every export below no-ops.
let Notifications = null;
if (Platform.OS !== "web") {
  try {
    Notifications = require("expo-notifications");
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    if (Platform.OS === "android") {
      // Android 8+ requires a notification channel before any notification
      // (scheduled or otherwise) will actually display.
      Notifications.setNotificationChannelAsync("deadlines", {
        name: "Deadline reminders",
        importance: Notifications.AndroidImportance.DEFAULT,
      }).catch(() => {});
    }
  } catch {
    Notifications = null;
  }
}

export function isNotificationSupported() {
  return Platform.OS !== "web" && Notifications !== null;
}

// Returns 'granted' | 'denied' | 'undetermined' | 'unsupported'
export async function getNotificationPermission() {
  if (!isNotificationSupported()) return "unsupported";
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status;
  } catch {
    return "unsupported";
  }
}

export async function requestNotificationPermission() {
  if (!isNotificationSupported()) return "unsupported";
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === "granted" || existing.status === "denied") {
      return existing.status;
    }
    const { status } = await Notifications.requestPermissionsAsync();
    return status;
  } catch {
    return "denied";
  }
}

/**
 * Picks the moment a reminder should fire: today at REMINDER_HOUR local time
 * if that moment hasn't passed yet, otherwise a few seconds from now (covers
 * same-day scheduling after REMINDER_HOUR for a deadline that's already
 * within the reminder window).
 */
function reminderFireDate() {
  const now = new Date();
  const today9am = new Date();
  today9am.setHours(REMINDER_HOUR, 0, 0, 0);
  if (today9am > now) return today9am;
  return new Date(now.getTime() + 5000);
}

/**
 * Cancels any previously scheduled deadline reminders and schedules fresh
 * local notifications for documents whose deadline falls within the
 * reminder window (and are not already resolved). Called on every dashboard
 * load once permission is granted — cancel-then-reschedule keeps this
 * idempotent instead of piling up duplicate notifications.
 */
export async function rescheduleUpcomingDeadlineNotifications(documents) {
  if (!isNotificationSupported()) return;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    const urgent = (documents || []).filter((doc) => {
      const days = daysUntil(doc.deadline);
      return days !== null && days >= 0 && days <= REMINDER_WINDOW_DAYS && doc.status !== "resolved";
    });

    for (const doc of urgent) {
      const fireDate = reminderFireDate();
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `Deadline coming up: ${doc.title}`,
          body: `Due ${doc.deadline}. Open the app to review it.`,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: fireDate,
          channelId: Platform.OS === "android" ? "deadlines" : undefined,
        },
      });
    }
  } catch {
    // Scheduling can fail in some environments (e.g. simulator without
    // notification support) — this is best-effort, never crash the screen.
  }
}
