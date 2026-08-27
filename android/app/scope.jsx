import { View, Text, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../src/theme/colors";

const builtNow = [
  "Full upload → review → verify → act → history flow, working end to end",
  "Click-to-verify citation mechanism: every AI claim highlights its exact source sentence, with a paragraph/line tag",
  "Three specialized agents (Explainer, Deadline, Action-planner) that answer follow-up questions grounded in the document's own extracted data, with citations",
  "Action plan with required per-step confirmation — no auto-submission of anything",
  "Document history with status tracking (needs review / in progress / resolved)",
  "Teal/red design system built around trust and urgency signaling",
];

const productionNext = [
  "Real OCR / document ingestion (Google Document AI, AWS Textract, or on-device OCR) to replace typed-in extracted text",
  "A real LLM (Claude) for claim extraction, summarization, and open-ended Q&A",
  "A persistence layer so uploads, verifications, and action plans survive app restarts and sync across devices",
  "Authentication and per-user document ownership",
  "Confidence scoring driven by real model uncertainty",
  "Multi-language support",
  "Push notifications for approaching deadlines",
];

function ScopeItem({ text, done }) {
  return (
    <View style={styles.item}>
      <Ionicons
        name={done ? "checkmark-circle" : "ellipse-outline"}
        size={18}
        color={done ? colors.teal600 : colors.ink400}
        style={{ marginTop: 2 }}
      />
      <Text style={styles.itemText}>{text}</Text>
    </View>
  );
}

export default function ScopeScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, gap: 16 }}>
      <View>
        <Text style={styles.title}>Project scope</Text>
        <Text style={styles.subtitle}>
          This build is a functional demo meant to prove the product experience and interaction
          model — not a production system. Here's exactly what's real today versus what a
          production rollout would add.
        </Text>
      </View>

      <View style={[styles.card, styles.cardTeal]}>
        <Text style={styles.cardHeaderTeal}>Working today</Text>
        {builtNow.map((t) => (
          <ScopeItem key={t} text={t} done />
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardHeader}>Planned for production</Text>
        {productionNext.map((t) => (
          <ScopeItem key={t} text={t} />
        ))}
      </View>

      <View style={[styles.card, { backgroundColor: colors.ink50 }]}>
        <Text style={styles.cardHeader}>How the agents work right now</Text>
        <Text style={styles.bodyText}>
          The Explainer, Deadline, and Action-planner agents run entirely on-device with no
          external API calls. Each agent matches your question against that document's own
          claims, glossary terms, dates, and action steps, then answers using only that data —
          so every answer is traceable and nothing is invented. Swapping in a real language model
          later means replacing the matching logic in src/agents/agentEngine.js — the agent
          interface and chat UI stay the same.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  title: { fontSize: 22, fontWeight: "600", color: colors.ink900 },
  subtitle: { fontSize: 13, color: colors.ink600, marginTop: 8, lineHeight: 20 },
  card: {
    borderWidth: 1,
    borderColor: colors.ink200,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    padding: 16,
    gap: 10,
  },
  cardTeal: { backgroundColor: colors.teal50, borderColor: colors.teal200 },
  cardHeader: { fontSize: 12, fontWeight: "600", color: colors.ink500, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 4 },
  cardHeaderTeal: { fontSize: 12, fontWeight: "600", color: colors.teal700, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 4 },
  item: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  itemText: { flex: 1, fontSize: 13, color: colors.ink800, lineHeight: 19 },
  bodyText: { fontSize: 13, color: colors.ink700, lineHeight: 20 },
});
