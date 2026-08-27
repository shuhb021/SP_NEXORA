import { useState, useRef } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme/colors";
import { askAgent } from "../api/client";

const agentMeta = {
  explainer: { icon: "book-outline", color: colors.teal700, bg: colors.teal50 },
  deadline: { icon: "time-outline", color: colors.red700, bg: colors.red50 },
  action: { icon: "checkbox-outline", color: colors.ink700, bg: colors.ink100 },
};

const suggestedQuestions = [
  "What does this document mean?",
  "What happens if I miss the deadline?",
  "What should I do next?",
];

export function AgentChat({ doc }) {
  const [messages, setMessages] = useState([
    {
      role: "system",
      text: "Ask a question about this document. Three specialized agents are ready — an explainer, a deadline checker, and an action planner — each one answers from this document only.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isAsking, setIsAsking] = useState(false);
  const scrollRef = useRef(null);

  const scrollToEnd = () => {
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  const ask = async (question) => {
    if (!question.trim() || isAsking) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: question }]);
    scrollToEnd();
    setIsAsking(true);
    try {
      const result = await askAgent(doc.id, question);
      setMessages((prev) => [
        ...prev,
        {
          role: "agent",
          agentId: result.agentId,
          agentName: result.agentName,
          text: result.text,
          citation: result.citation,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "agent",
          agentId: "explainer",
          agentName: "Explainer agent",
          text: err.message || "Something went wrong answering that question. Please try again.",
          citation: null,
        },
      ]);
    } finally {
      setIsAsking(false);
      scrollToEnd();
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.teal600} />
        <Text style={styles.headerText}>Ask about this document</Text>
      </View>

      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={{ gap: 12 }}>
        {messages.map((m, i) => {
          if (m.role === "system") {
            return (
              <Text key={i} style={styles.systemText}>
                {m.text}
              </Text>
            );
          }
          if (m.role === "user") {
            return (
              <View key={i} style={styles.userRow}>
                <Text style={styles.userBubble}>{m.text}</Text>
              </View>
            );
          }
          const meta = agentMeta[m.agentId] ?? agentMeta.explainer;
          return (
            <View key={i} style={styles.agentGroup}>
              <View style={[styles.agentTag, { backgroundColor: meta.bg }]}>
                <Ionicons name={meta.icon} size={12} color={meta.color} />
                <Text style={[styles.agentTagText, { color: meta.color }]}>{m.agentName}</Text>
              </View>
              <Text style={styles.agentBubble}>{m.text}</Text>
              {m.citation && (
                <Text style={styles.citation}>
                  Source: Paragraph {m.citation.paragraph}, line {m.citation.line} — "
                  {m.citation.sourceText}"
                </Text>
              )}
            </View>
          );
        })}
        {isAsking && (
          <View style={styles.agentGroup}>
            <View style={[styles.agentTag, { backgroundColor: colors.ink100 }]}>
              <ActivityIndicator size="small" color={colors.ink600} />
              <Text style={[styles.agentTagText, { color: colors.ink600 }]}>Thinking…</Text>
            </View>
            <Text style={styles.agentBubble}>Looking through the document…</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.chips}>
        {suggestedQuestions.map((q) => (
          <Pressable key={q} onPress={() => ask(q)} disabled={isAsking} style={[styles.chip, isAsking && { opacity: 0.5 }]}>
            <Text style={styles.chipText}>{q}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.inputRow}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Type a question about this document…"
          placeholderTextColor={colors.ink400}
          style={styles.input}
          onSubmitEditing={() => ask(input)}
          returnKeyType="send"
          editable={!isAsking}
        />
        <Pressable onPress={() => ask(input)} disabled={isAsking} style={[styles.sendButton, isAsking && { opacity: 0.5 }]}>
          <Ionicons name="send" size={16} color={colors.white} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.ink200,
    backgroundColor: colors.white,
    padding: 16,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  headerText: { fontSize: 12, fontWeight: "600", color: colors.ink500, textTransform: "uppercase", letterSpacing: 0.4 },
  scroll: { maxHeight: 260, marginBottom: 12 },
  systemText: { fontSize: 13, color: colors.ink500, lineHeight: 19 },
  userRow: { alignItems: "flex-end" },
  userBubble: {
    backgroundColor: colors.teal600,
    color: colors.white,
    borderRadius: radius.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
    maxWidth: "85%",
    overflow: "hidden",
  },
  agentGroup: { alignItems: "flex-start", gap: 4 },
  agentTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  agentTagText: { fontSize: 11, fontWeight: "600" },
  agentBubble: {
    backgroundColor: colors.ink50,
    color: colors.ink800,
    borderRadius: radius.card,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 13,
    lineHeight: 19,
    maxWidth: "92%",
  },
  citation: { fontSize: 11, color: colors.teal700, paddingLeft: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  chip: {
    borderWidth: 1,
    borderColor: colors.ink200,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: { fontSize: 11, color: colors.ink600 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.ink300,
    borderRadius: radius.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.ink900,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: radius.card,
    backgroundColor: colors.teal600,
    alignItems: "center",
    justifyContent: "center",
  },
});
