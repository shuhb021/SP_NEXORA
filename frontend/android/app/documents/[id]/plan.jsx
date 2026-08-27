import { useState, useEffect } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator, Platform } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getDocument, updateActionPlan } from "../../../src/api/client";
import { Button } from "../../../src/components/Button";
import { colors, radius } from "../../../src/theme/colors";
import { exportActionPlan } from "../../../src/lib/exportActionPlan";

function formatDate(date) {
  if (!date) return "no date set";
  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ActionPlanScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [doc, setDoc] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [steps, setSteps] = useState([]);
  const [confirmingIndex, setConfirmingIndex] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    getDocument(id)
      .then((data) => {
        if (!cancelled) {
          setDoc(data);
          setSteps(data.actionPlan ?? []);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load document.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator color={colors.teal600} />
        <Text style={styles.emptyText}>Loading…</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Text style={[styles.emptyText, { color: colors.red700 }]}>{error}</Text>
      </View>
    );
  }

  if (!doc) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyText}>Document not found.</Text>
      </View>
    );
  }

  const completedCount = steps.filter((s) => s.done).length;

  const requestToggle = (index) => {
    if (steps[index].done) {
      toggleStep(index);
      return;
    }
    setConfirmingIndex(index);
  };

  const handleExport = async () => {
    if (Platform.OS === "web") {
      setExportError("Exporting isn't supported in the web preview.");
      return;
    }
    setExportError(null);
    setIsExporting(true);
    try {
      await exportActionPlan(doc, steps);
    } catch (err) {
      setExportError(err.message || "Failed to export action plan.");
    } finally {
      setIsExporting(false);
    }
  };

  // Optimistic update: flip the step locally and PATCH the backend. On
  // success, reconcile with the server's returned plan (in case it
  // recomputed anything). On failure, revert to the pre-toggle snapshot.
  const toggleStep = async (index) => {
    const previousSteps = steps;
    const nextSteps = steps.map((s, i) => (i === index ? { ...s, done: !s.done } : s));
    setSteps(nextSteps);
    setConfirmingIndex(null);
    setIsSaving(true);
    try {
      const updated = await updateActionPlan(doc.id, nextSteps);
      setSteps(updated?.actionPlan ?? nextSteps);
    } catch {
      setSteps(previousSteps);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, gap: 12 }}>
      <View style={{ marginBottom: 8 }}>
        <Text style={styles.eyebrow}>{doc.type}</Text>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Action plan</Text>
          <Pressable
            onPress={handleExport}
            disabled={isExporting || steps.length === 0}
            style={[styles.exportButton, (isExporting || steps.length === 0) && { opacity: 0.5 }]}
          >
            {isExporting ? (
              <ActivityIndicator size="small" color={colors.ink800} />
            ) : (
              <Ionicons name="share-outline" size={16} color={colors.ink800} />
            )}
            <Text style={styles.exportButtonText}>Export</Text>
          </Pressable>
        </View>
        <Text style={styles.subtitle}>
          {completedCount} of {steps.length} steps completed. Each step needs your confirmation
          before it's marked done — nothing is submitted automatically.
          {isSaving ? " Saving…" : ""}
        </Text>
        {exportError && <Text style={styles.exportError}>{exportError}</Text>}
      </View>

      {steps.map((step, index) => (
        <View key={index} style={[styles.stepCard, step.done && styles.stepCardDone]}>
          <Pressable onPress={() => requestToggle(index)} style={styles.stepRow}>
            <View style={[styles.checkCircle, step.done && styles.checkCircleDone]}>
              {step.done && <Ionicons name="checkmark" size={14} color={colors.white} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.stepText, step.done && styles.stepTextDone]}>{step.step}</Text>
              <Text style={styles.stepDue}>Due {formatDate(step.dueDate)}</Text>
            </View>
          </Pressable>

          {confirmingIndex === index && (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmText}>Confirm you've completed this step?</Text>
              <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
                <Button variant="primary" onPress={() => toggleStep(index)} style={{ flex: 1, paddingVertical: 8 }}>
                  Confirm
                </Button>
                <Button variant="ghost" onPress={() => setConfirmingIndex(null)} style={{ flex: 1, paddingVertical: 8 }}>
                  Cancel
                </Button>
              </View>
            </View>
          )}
        </View>
      ))}

      <Button variant="outline" onPress={() => router.push("/documents")} style={{ marginTop: 12, marginBottom: 12 }}>
        Back to history
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  centerContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.paper },
  emptyText: { padding: 24, color: colors.ink600 },
  eyebrow: { fontSize: 12, fontWeight: "600", color: colors.teal600, textTransform: "uppercase", letterSpacing: 0.5 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2 },
  title: { fontSize: 22, fontWeight: "600", color: colors.ink900 },
  subtitle: { fontSize: 13, color: colors.ink600, marginTop: 8, lineHeight: 19 },
  exportButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.ink300,
    borderRadius: radius.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  exportButtonText: { fontSize: 13, fontWeight: "600", color: colors.ink800 },
  exportError: { fontSize: 12, color: colors.red700, marginTop: 8 },
  stepCard: {
    borderWidth: 1,
    borderColor: colors.ink200,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    padding: 16,
  },
  stepCardDone: { backgroundColor: colors.ink50 },
  stepRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.ink300,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  checkCircleDone: { backgroundColor: colors.teal600, borderColor: colors.teal600 },
  stepText: { fontSize: 14, fontWeight: "600", color: colors.ink900 },
  stepTextDone: { color: colors.ink500, textDecorationLine: "line-through" },
  stepDue: { fontSize: 12, color: colors.ink500, marginTop: 4 },
  confirmBox: {
    marginTop: 14,
    marginLeft: 36,
    backgroundColor: colors.teal50,
    borderWidth: 1,
    borderColor: colors.teal200,
    borderRadius: radius.card,
    padding: 12,
  },
  confirmText: { fontSize: 13, color: colors.teal700 },
});
