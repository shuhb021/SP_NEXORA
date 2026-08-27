import { Platform } from "react-native";

function formatDate(date) {
  if (!date) return "no due date";
  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function sanitizeFilename(title) {
  return (title || "action-plan").replace(/[^a-z0-9-_]+/gi, "-").toLowerCase();
}

function buildPlanText(doc, steps) {
  const completedCount = steps.filter((s) => s.done).length;
  const lines = [
    "ACTION PLAN",
    doc.type || "Document",
    doc.title || "Untitled document",
    `${completedCount} of ${steps.length} steps completed`,
    "",
    "----------------------------------------",
    "",
  ];
  steps.forEach((step, index) => {
    const statusMark = step.done ? "[Done]" : "[Not done]";
    lines.push(`${index + 1}. ${step.step} ${statusMark}`);
    lines.push(`   Due ${formatDate(step.dueDate)}`);
    lines.push("");
  });
  return lines.join("\n");
}

/**
 * Writes a plain-text summary of a document's action plan to the app cache
 * directory and opens the native share sheet. There is no client-side PDF
 * library in RN like jsPDF on web, so this uses a plain-text summary instead
 * (equivalent content: title, type, progress, each step's text/due
 * date/done status) shared via expo-sharing.
 *
 * Guarded for web, where expo-sharing / expo-file-system's document
 * directory APIs aren't available — callers should avoid invoking this on
 * web, but this also fails soft (throws a clear error) just in case.
 */
export async function exportActionPlan(doc, steps) {
  if (Platform.OS === "web") {
    throw new Error("Exporting isn't supported in the web preview.");
  }

  const FileSystem = require("expo-file-system");
  const Sharing = require("expo-sharing");

  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) {
    throw new Error("Sharing isn't available on this device.");
  }

  const content = buildPlanText(doc, steps);
  const filename = `${sanitizeFilename(doc.title)}-action-plan.txt`;
  const fileUri = `${FileSystem.cacheDirectory}${filename}`;

  await FileSystem.writeAsStringAsync(fileUri, content, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  await Sharing.shareAsync(fileUri, {
    mimeType: "text/plain",
    dialogTitle: "Share action plan",
  });
}
