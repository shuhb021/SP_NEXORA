import { useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getDocument } from "../../../src/data/mockDocuments";
import { Button } from "../../../src/components/Button";
import { colors, radius } from "../../../src/theme/colors";

function formatDate(date) {
  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ActionPlanScreen() {
  const { id } = useLocalSearchParams();
  const doc = getDocument(id);
  const router = useRouter();
  const [steps, setSteps] = useState(doc?.actionPlan ?? []);
  const [confirmingIndex, setConfirmingIndex] = useState(null);

  if (!doc) {
    return (
      <View style={styles.container}>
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

  const toggleStep = (index) => {
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, done: !s.done } : s)));
    setConfirmingIndex(null);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, gap: 12 }}>
      <View style={{ marginBottom: 8 }}>
        <Text style={styles.eyebrow}>{doc.type}</Text>
        <Text style={styles.title}>Action plan</Text>
        <Text style={styles.subtitle}>
          {completedCount} of {steps.length} steps completed. Each step needs your confirmation
          before it's marked done — nothing is submitted automatically.
        </Text>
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
  emptyText: { padding: 24, color: colors.ink600 },
  eyebrow: { fontSize: 12, fontWeight: "600", color: colors.teal600, textTransform: "uppercase", letterSpacing: 0.5 },
  title: { fontSize: 22, fontWeight: "600", color: colors.ink900, marginTop: 2 },
  subtitle: { fontSize: 13, color: colors.ink600, marginTop: 8, lineHeight: 19 },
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
