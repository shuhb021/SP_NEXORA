import { View, Text, StyleSheet } from "react-native";
import { colors, radius } from "../theme/colors";

const statusStyles = {
  "needs-review": { bg: colors.ink100, text: colors.ink700, border: colors.ink200, label: "Needs review" },
  "in-progress": { bg: colors.teal50, text: colors.teal700, border: colors.teal200, label: "In progress" },
  resolved: { bg: colors.ink50, text: colors.ink500, border: colors.ink200, label: "Resolved" },
};

export function StatusBadge({ status }) {
  const s = statusStyles[status];
  return (
    <View style={[styles.pill, { backgroundColor: s.bg, borderColor: s.border }]}>
      <Text style={[styles.pillText, { color: s.text }]}>{s.label}</Text>
    </View>
  );
}

const confidenceStyles = {
  high: { bg: colors.teal50, text: colors.teal700, border: colors.teal200, label: "High confidence" },
  medium: { bg: colors.amber50, text: colors.amber700, border: colors.amber200, label: "Medium confidence" },
  low: { bg: colors.ink100, text: colors.ink600, border: colors.ink200, label: "Low confidence" },
};

export function ConfidenceBadge({ confidence }) {
  const s = confidenceStyles[confidence];
  return (
    <View style={[styles.pill, { backgroundColor: s.bg, borderColor: s.border }]}>
      <Text style={[styles.pillText, { color: s.text }]}>{s.label}</Text>
    </View>
  );
}

export function daysUntil(date) {
  if (!date) return null;
  const target = new Date(date + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function isUrgentDeadline(date) {
  const days = daysUntil(date);
  return days !== null && days <= 7;
}

export function DeadlineBadge({ date, compact = false }) {
  const formatted = new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: compact ? "short" : "long",
    day: "numeric",
    year: "numeric",
  });
  const urgent = isUrgentDeadline(date);

  if (compact) {
    return (
      <View
        style={[
          styles.pill,
          urgent
            ? { backgroundColor: colors.red50, borderColor: colors.red200 }
            : { backgroundColor: colors.ink50, borderColor: colors.ink200 },
        ]}
      >
        <Text style={[styles.pillText, { color: urgent ? colors.red700 : colors.ink600, fontWeight: "600" }]}>
          {formatted}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.pill, { backgroundColor: colors.red50, borderColor: colors.red200 }]}>
      <Text style={[styles.pillText, { color: colors.red700, fontWeight: "700" }]}>
        Deadline: {formatted}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
    alignSelf: "flex-start",
  },
  pillText: {
    fontSize: 12,
    fontWeight: "500",
  },
});
