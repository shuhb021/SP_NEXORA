import { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { StatusBadge, DeadlineBadge } from "../src/components/Badge";
import { colors } from "../src/theme/colors";
import { listDocuments } from "../src/api/client";
import { useAuth } from "../src/auth/AuthContext";
import { NexaOrb } from "../src/components/NexaOrb";
import { NexaAssistantModal } from "../src/components/NexaAssistantModal";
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

function getDaysRemaining(deadlineStr) {
  if (!deadlineStr) return null;
  const now = new Date();
  const d = new Date(deadlineStr);
  const diffDays = Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays;
}

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [notifyPermission, setNotifyPermission] = useState("undetermined");
  const [assistantVisible, setAssistantVisible] = useState(false);

  const fetchDocs = async (isRefresh = false) => {
    if (isRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);

    try {
      const permission = await getNotificationPermission();
      setNotifyPermission(permission);

      const docs = await listDocuments();
      setDocuments(docs || []);
      if (permission === "granted" && docs) {
        rescheduleUpcomingDeadlineNotifications(docs);
      }
    } catch (err) {
      setError(err.message || "Failed to load documents.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDocs();
    }, [])
  );

  const handleEnableNotifications = async () => {
    const permission = await requestNotificationPermission();
    setNotifyPermission(permission);
    if (permission === "granted") {
      rescheduleUpcomingDeadlineNotifications(documents);
    }
  };

  const firstName = user?.name ? user.name.split(" ")[0] : "there";

  const urgentDocs = documents
    .filter((d) => d.deadline && d.status !== "resolved")
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

  return (
    <View style={styles.screenWrapper}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => fetchDocs(true)}
            tintColor={colors.indigo600}
          />
        }
      >
        {/* NEXAURA Hero Branding Card */}
        <View style={styles.brandHeroCard}>
          <View style={styles.brandHeroContent}>
            <View style={styles.brandTaglinePill}>
              <Text style={styles.brandTaglinePillText}>AI-POWERED DOCUMENT & LIFE INTELLIGENCE</Text>
            </View>
            <Text style={styles.heroTitle}>NEXAURA</Text>
            <Text style={styles.heroSubtitle}>Beyond Information. Into Intelligence.</Text>
          </View>
          <View style={styles.heroOrbContainer}>
            <NexaOrb size="md" onPress={() => setAssistantVisible(true)} />
          </View>
        </View>

        {/* Welcome Section */}
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeTitle}>Welcome back, {firstName}!</Text>
          <Text style={styles.welcomeSubtitle}>
            {documents.length} document{documents.length === 1 ? "" : "s"} indexed in your vault
          </Text>
        </View>

        {/* Quick Actions 2x2 Grid */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
        </View>

        <View style={styles.quickGrid}>
          {/* Action 1: Upload */}
          <Pressable
            onPress={() => router.push("/upload")}
            style={({ pressed }) => [styles.actionCard, pressed && styles.cardPressed]}
          >
            <View style={[styles.actionIconWrap, { backgroundColor: colors.indigo50 }]}>
              <Ionicons name="cloud-upload" size={22} color={colors.indigo600} />
            </View>
            <Text style={styles.actionCardTitle}>Upload</Text>
            <Text style={styles.actionCardDesc}>Add PDF or image</Text>
          </Pressable>

          {/* Action 2: Ask NEXAURA */}
          <Pressable
            onPress={() => setAssistantVisible(true)}
            style={({ pressed }) => [styles.actionCard, pressed && styles.cardPressed]}
          >
            <View style={[styles.actionIconWrap, { backgroundColor: "rgba(34, 211, 238, 0.15)" }]}>
              <Ionicons name="sparkles" size={22} color={colors.cyan600} />
            </View>
            <Text style={styles.actionCardTitle}>Ask NEXAURA</Text>
            <Text style={styles.actionCardDesc}>Document assistant</Text>
          </Pressable>

          {/* Action 3: Deadlines */}
          <Pressable
            onPress={() => router.push("/documents")}
            style={({ pressed }) => [styles.actionCard, pressed && styles.cardPressed]}
          >
            <View style={[styles.actionIconWrap, { backgroundColor: colors.red50 }]}>
              <Ionicons name="time" size={22} color={colors.red600} />
            </View>
            <Text style={styles.actionCardTitle}>Deadlines</Text>
            <Text style={styles.actionCardDesc}>Due dates & alerts</Text>
          </Pressable>

          {/* Action 4: Full Vault */}
          <Pressable
            onPress={() => router.push("/documents")}
            style={({ pressed }) => [styles.actionCard, pressed && styles.cardPressed]}
          >
            <View style={[styles.actionIconWrap, { backgroundColor: colors.slate100 }]}>
              <Ionicons name="folder-open" size={22} color={colors.slate700} />
            </View>
            <Text style={styles.actionCardTitle}>All Documents</Text>
            <Text style={styles.actionCardDesc}>View full history</Text>
          </Pressable>
        </View>

        {/* Notification Banner */}
        {isNotificationSupported() && notifyPermission === "undetermined" && (
          <View style={styles.notifyBanner}>
            <Ionicons name="notifications-outline" size={20} color={colors.indigo600} />
            <Text style={styles.notifyText}>
              Turn on notifications to get alerted before any critical deadline.
            </Text>
            <Pressable onPress={handleEnableNotifications} style={styles.notifyButton}>
              <Text style={styles.notifyButtonText}>Enable</Text>
            </Pressable>
          </View>
        )}

        {/* Horizontal Documents Carousel */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>My Documents</Text>
          <Pressable onPress={() => router.push("/documents")}>
            <Text style={styles.viewAllText}>View All ({documents.length})</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="small" color={colors.indigo600} />
            <Text style={styles.centerText}>Loading documents…</Text>
          </View>
        ) : error ? (
          <View style={[styles.centerBox, styles.errorBox]}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : documents.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="document-text-outline" size={32} color={colors.slate400} />
            <Text style={styles.emptyTitle}>No documents yet</Text>
            <Text style={styles.emptySubtitle}>
              Upload contracts, notices, or utility bills to start NEXAURA intelligence.
            </Text>
            <Pressable onPress={() => router.push("/upload")} style={styles.uploadPromptButton}>
              <Text style={styles.uploadPromptText}>Upload Document</Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carouselContainer}
          >
            {documents.slice(0, 10).map((doc) => {
              const daysLeft = getDaysRemaining(doc.deadline);
              const isUrgent = daysLeft !== null && daysLeft <= 7 && doc.status !== "resolved";

              return (
                <Pressable
                  key={doc.id}
                  onPress={() => router.push(`/documents/${doc.id}`)}
                  style={({ pressed }) => [
                    styles.docCard,
                    isUrgent && styles.docCardUrgent,
                    pressed && styles.cardPressed,
                  ]}
                >
                  <View style={styles.docCardHeader}>
                    <View style={styles.docCardIcon}>
                      <Ionicons name="document-text" size={18} color={colors.indigo600} />
                    </View>
                    <StatusBadge status={doc.status} />
                  </View>

                  <Text style={styles.docCardTitle} numberOfLines={2}>
                    {doc.title}
                  </Text>
                  <Text style={styles.docCardType}>{doc.type || "Official Document"}</Text>

                  <View style={styles.docCardFooter}>
                    {doc.deadline ? (
                      <DeadlineBadge date={doc.deadline} compact />
                    ) : (
                      <Text style={styles.docCardDate}>Uploaded {formatDate(doc.createdAt)}</Text>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Upcoming Deadlines Section */}
        {urgentDocs.length > 0 && (
          <View style={{ marginTop: 24 }}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Upcoming Deadlines</Text>
              <Text style={styles.sectionSubtitle}>Prioritized compliance obligations</Text>
            </View>

            <View style={styles.deadlinesList}>
              {urgentDocs.slice(0, 4).map((d) => {
                const days = getDaysRemaining(d.deadline);
                const isVeryUrgent = days !== null && days <= 3;

                return (
                  <Pressable
                    key={d.id}
                    onPress={() => router.push(`/documents/${d.id}`)}
                    style={({ pressed }) => [
                      styles.deadlineRow,
                      isVeryUrgent && styles.deadlineRowUrgent,
                      pressed && styles.cardPressed,
                    ]}
                  >
                    <View style={styles.deadlineIconBox}>
                      <Ionicons
                        name="alert-circle"
                        size={20}
                        color={isVeryUrgent ? colors.red600 : colors.amber700}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.deadlineTitle} numberOfLines={1}>
                        {d.title}
                      </Text>
                      <Text style={styles.deadlineDueText}>
                        Due: {formatDate(d.deadline)}
                        {days !== null && (
                          <Text
                            style={{
                              color: isVeryUrgent ? colors.red700 : colors.amber700,
                              fontWeight: "600",
                            }}
                          >
                            {" "}
                            ({days <= 0 ? "Due today / overdue" : `${days} day${days === 1 ? "" : "s"} left`})
                          </Text>
                        )}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.slate400} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Floating Animated NEXAURA Orb Button */}
      <View style={styles.floatingOrbContainer}>
        <NexaOrb size="md" onPress={() => setAssistantVisible(true)} />
      </View>

      {/* Assistant Modal Sheet */}
      <NexaAssistantModal
        visible={assistantVisible}
        onClose={() => setAssistantVisible(false)}
        userName={firstName}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: {
    flex: 1,
    backgroundColor: colors.slate50,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 90,
  },
  brandHeroCard: {
    backgroundColor: colors.slate950,
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  brandHeroContent: {
    flex: 1,
    paddingRight: 12,
  },
  brandTaglinePill: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(99, 102, 241, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(99, 102, 241, 0.4)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 8,
  },
  brandTaglinePillText: {
    fontSize: 8.5,
    fontWeight: "700",
    color: "#a5b4fc",
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: 0.5,
  },
  heroSubtitle: {
    fontSize: 12,
    color: colors.slate300,
    marginTop: 4,
    fontWeight: "500",
  },
  heroOrbContainer: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  welcomeSection: {
    marginBottom: 20,
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.slate900,
  },
  welcomeSubtitle: {
    fontSize: 13,
    color: colors.slate500,
    marginTop: 3,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.slate900,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colors.slate500,
    marginTop: 2,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.indigo600,
  },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
  },
  actionCard: {
    width: "48%",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.slate200,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  actionIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  actionCardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.slate900,
  },
  actionCardDesc: {
    fontSize: 11,
    color: colors.slate500,
    marginTop: 2,
  },
  notifyBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.indigo50,
    borderWidth: 1,
    borderColor: colors.indigo200,
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  notifyText: {
    flex: 1,
    fontSize: 12,
    color: colors.indigo900,
    lineHeight: 17,
  },
  notifyButton: {
    backgroundColor: colors.indigo600,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  notifyButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.white,
  },
  carouselContainer: {
    gap: 12,
    paddingRight: 10,
  },
  docCard: {
    width: 220,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.slate200,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  docCardUrgent: {
    borderColor: colors.red200,
    backgroundColor: "#fffafa",
  },
  docCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  docCardIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.indigo50,
    alignItems: "center",
    justifyContent: "center",
  },
  docCardTitle: {
    fontSize: 13.5,
    fontWeight: "600",
    color: colors.slate900,
    lineHeight: 18,
    minHeight: 36,
  },
  docCardType: {
    fontSize: 11,
    color: colors.slate500,
    marginTop: 4,
  },
  docCardFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  docCardDate: {
    fontSize: 11,
    color: colors.slate400,
  },
  deadlinesList: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate200,
    overflow: "hidden",
  },
  deadlineRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
    gap: 12,
  },
  deadlineRowUrgent: {
    backgroundColor: colors.red50,
  },
  deadlineIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  deadlineTitle: {
    fontSize: 13.5,
    fontWeight: "600",
    color: colors.slate900,
  },
  deadlineDueText: {
    fontSize: 11.5,
    color: colors.slate500,
    marginTop: 2,
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate200,
    padding: 24,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.slate800,
  },
  emptySubtitle: {
    fontSize: 12,
    color: colors.slate500,
    textAlign: "center",
    lineHeight: 17,
  },
  uploadPromptButton: {
    backgroundColor: colors.indigo600,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 8,
  },
  uploadPromptText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.white,
  },
  centerBox: {
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  centerText: {
    fontSize: 13,
    color: colors.slate500,
  },
  errorBox: {
    backgroundColor: colors.red50,
    borderRadius: 12,
  },
  errorText: {
    fontSize: 13,
    color: colors.red700,
  },
  floatingOrbContainer: {
    position: "absolute",
    bottom: 24,
    right: 20,
    zIndex: 99,
  },
});
