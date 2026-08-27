const LAST_NOTIFIED_KEY = "aln_last_deadline_notify";
const REMINDER_WINDOW_DAYS = 3;

function daysUntil(date) {
  if (!date) return null;
  const target = new Date(date + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function isNotificationSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export async function requestNotificationPermission() {
  if (!isNotificationSupported()) return "unsupported";
  if (Notification.permission === "granted" || Notification.permission === "denied") {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

/**
 * Shows a browser notification for documents whose deadline is within the
 * reminder window, at most once per calendar day (tracked in localStorage).
 * This is a lightweight, tab-open-only mechanism — no service worker / push.
 */
export function maybeNotifyUpcomingDeadlines(documents) {
  if (!isNotificationSupported() || Notification.permission !== "granted") return;

  let lastNotified = null;
  try {
    lastNotified = localStorage.getItem(LAST_NOTIFIED_KEY);
  } catch {
    // ignore storage errors
  }
  const today = todayKey();
  if (lastNotified === today) return;

  const urgent = (documents || []).filter((doc) => {
    const days = daysUntil(doc.deadline);
    return days !== null && days >= 0 && days <= REMINDER_WINDOW_DAYS && doc.status !== "resolved";
  });

  if (urgent.length === 0) return;

  try {
    const title =
      urgent.length === 1
        ? `Deadline coming up: ${urgent[0].title}`
        : `${urgent.length} deadlines coming up soon`;
    const body =
      urgent.length === 1
        ? `Due ${urgent[0].deadline}. Open Life admin navigator to review it.`
        : urgent.map((d) => `${d.title} — due ${d.deadline}`).join("\n");

    new Notification(title, { body });

    localStorage.setItem(LAST_NOTIFIED_KEY, today);
  } catch {
    // Notification construction can throw in some contexts (e.g. denied mid-flight) — ignore.
  }
}
