import { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { StatusBadge, DeadlineBadge, isUrgentDeadline } from "../src/components/Badge";
import { Button } from "../src/components/Button";
import { colors, radius } from "../src/theme/colors";
import { listDocuments } from "../src/api/client";
import {
  isNotificationSupported,
  getNotificationPermission,
  requestNotificationPermission,
  rescheduleUpcomingDeadlineNotifications,
} from "../src/lib/deadlineNotifications";

function formatDate(date) {
  if (!date) return "unknown date";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function sortByDeadline(docs) {
  return [...docs].sort((a, b) => {
    if (!a.deadline && !b.deadline) return 0;
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return new Date(a.deadline) - new Date(b.deadline);
  });
}

export default function DashboardScreen() {
  const router = useRouter();
  const [documents, setDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notifyPermission, setNotifyPermission] = useState("undetermined");

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setIsLoading(true);
      setError(null);

      (async () => {
        const permission = await getNotificationPermission();
        if (!cancelled) setNotifyPermission(permission);

        try {
          const docs = await listDocuments();
          if (cancelled) return;
          setDocuments(docs);
          if (permission === "granted") {
            rescheduleUpcomingDeadlineNotifications(docs);
          }
        } catch (err) {
          if (!cancelled) setError(err.message || "Failed to load documents.");
        } finally {
          if (!cancelled) setIsLoading(false);
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [])
  );

  const handleEnableNotifications = async () => {
    const permission = await requestNotificationPermission();
    setNotifyPermission(permission);
    if (permission === "granted") {
      rescheduleUpcomingDeadlineNotifications(documents);
    }
  };

  const sorted = sortByDeadline(documents);
  const urgentCount = documents.filter((d) => isUrgentDeadline(d.deadline) && d.status !== "resolved").length;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Dashboard</Text>
        <Text style={styles.subtitle}>
          Your documents, soonest deadline first.
          {urgentCount > 0 && (
            <Text style={styles.urgentText}>
              {" "}
              {urgentCount} need{urgentCount === 1 ? "s" : ""} attention this week.
            </Text>
          )}
        </Text>
      </View>

      <View style={styles.actionsRow}>
        <Button variant="outline" onPress={() => router.push("/documents")} style={{ flex: 1 }}>
          <Ionicons name="time-outline" size={16} color={colors.ink800} /> Full history
        </Button>
        <Button onPress={() => router.push("/upload")} style={{ flex: 1 }}>
          <Ionicons name="add" size={16} color={colors.white} /> Upload new
        </Button>
      </View>

      {isNotificationSupported() && notifyPermission === "undetermined" && (
        <View style={styles.notifyBanner}>
          <Ionicons name="notifications-outline" size={18} color={colors.teal600} />
          <Text style={styles.notifyText}>
            Turn on notifications and we'll remind you when a deadline is within 3 days.
          </Text>
          <Pressable onPress={handleEnableNotifications} style={styles.notifyButton}>
            <Text style={styles.notifyButtonText}>Enable</Text>
          </Pressable>
        </View>
      )}

      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color={colors.teal600} />
          <Text style={styles.centerText}>Loading…</Text>
        </View>
      ) : error ? (
        <View style={[styles.centerBox, styles.errorBox]}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : sorted.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.centerText}>No documents yet.</Text>
          <Pressable onPress={() => router.push("/upload")}>
            <Text style={styles.linkText}>Upload one to get started</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(d) => String(d.id)}
          contentContainerStyle={{ gap: 1 }}
          renderItem={({ item }) => {
            const urgent = isUrgentDeadline(item.deadline) && item.status !== "resolved";
            return (
              <Pressable
                onPress={() => router.push(`/documents/${item.id}`)}
                style={[styles.row, urgent && styles.rowUrgent]}
              >
                <View style={styles.iconCircle}>
                  <Ionicons name="document-text-outline" size={18} color={colors.teal600} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.docTitle, urgent && styles.docTitleUrgent]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.docMeta}>
                    {item.type} · Uploaded {formatDate(item.createdAt)}
                  </Text>
                </View>
                {item.deadline && <DeadlineBadge date={item.deadline} compact />}
                <StatusBadge status={item.status} />
                <Ionicons name="chevron-forward" size={18} color={colors.ink400} />
              </Pressable>
            );
          }}
          style={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  headerRow: { marginBottom: 16 },
  title: { fontSize: 22, fontWeight: "600", color: colors.ink900 },
  subtitle: { fontSize: 13, color: colors.ink600, marginTop: 4, lineHeight: 19 },
  urgentText: { color: colors.red700, fontWeight: "600" },
  actionsRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  notifyBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: colors.teal200,
    backgroundColor: colors.teal50,
    borderRadius: radius.card,
    padding: 14,
    marginBottom: 16,
  },
  notifyText: { flex: 1, fontSize: 12.5, color: colors.teal700, lineHeight: 18 },
  notifyButton: {
    backgroundColor: colors.teal600,
    borderRadius: radius.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  notifyButtonText: { fontSize: 12, fontWeight: "600", color: colors.white },
  list: {
    borderWidth: 1,
    borderColor: colors.ink200,
    borderRadius: radius.card,
    backgroundColor: colors.white,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.ink100,
  },
  rowUrgent: { backgroundColor: colors.red50 },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.card,
    backgroundColor: colors.teal50,
    alignItems: "center",
    justifyContent: "center",
  },
  docTitle: { fontSize: 14, fontWeight: "600", color: colors.ink900 },
  docTitleUrgent: { color: colors.red700 },
  docMeta: { fontSize: 12, color: colors.ink500, marginTop: 2 },
  centerBox: {
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.ink200,
    borderRadius: radius.card,
    backgroundColor: colors.white,
  },
  centerText: { fontSize: 13, color: colors.ink600, textAlign: "center" },
  linkText: { fontSize: 13, color: colors.teal700, fontWeight: "600", textDecorationLine: "underline" },
  errorBox: { backgroundColor: colors.red50, borderColor: colors.red200 },
  errorText: { fontSize: 13, color: colors.red700, textAlign: "center" },
});
