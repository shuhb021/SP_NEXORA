import React, { useState, useRef, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { NexaOrb } from "./NexaOrb";
import { colors } from "../theme/colors";
import { chatVault } from "../api/client";

const SUGGESTIONS = [
  "What deadlines are coming up?",
  "Summarize my latest document",
  "Are there any penalty clauses?",
  "What actions should I take next?",
];

export function NexaAssistantModal({ visible, onClose, userName = "there" }) {
  const [messages, setMessages] = useState([
    {
      id: "init",
      role: "assistant",
      text: `Hello ${userName}! I am NEXAURA, your document and life intelligence assistant. How can I help you today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [isAsking, setIsAsking] = useState(false);
  const [orbState, setOrbState] = useState("idle");
  const scrollRef = useRef(null);

  const scrollToEnd = () => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  };

  useEffect(() => {
    if (visible) {
      scrollToEnd();
    }
  }, [visible, messages]);

  const handleSend = async (textToSend) => {
    const q = (textToSend || input).trim();
    if (!q || isAsking) return;

    setInput("");
    const userMsg = {
      id: `usr-${Date.now()}`,
      role: "user",
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsAsking(true);
    setOrbState("thinking");
    scrollToEnd();

    try {
      const res = await chatVault(q);
      const replyText =
        res?.reply ||
        res?.text ||
        "I analyzed your documents but could not find a specific match.";

      const aiMsg = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        text: replyText,
        citations: res?.citations || [],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, aiMsg]);
      setOrbState("idle");
    } catch (err) {
      const errMsg = {
        id: `err-${Date.now()}`,
        role: "assistant",
        text:
          err?.message ||
          "Unable to connect to NEXAURA intelligence service. Please check your network connection.",
        isError: true,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errMsg]);
      setOrbState("idle");
    } finally {
      setIsAsking(false);
      scrollToEnd();
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <NexaOrb size="sm" state={orbState} />
              <View style={{ marginLeft: 10 }}>
                <View style={styles.brandBadgeRow}>
                  <Text style={styles.brandTitle}>NEXAURA</Text>
                  <View style={styles.liveBadge}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveBadgeText}>Online</Text>
                  </View>
                </View>
                <Text style={styles.brandSubtitle}>Beyond Information. Into Intelligence.</Text>
              </View>
            </View>

            <Pressable onPress={onClose} style={styles.closeButton} hitSlop={12}>
              <Ionicons name="close" size={20} color={colors.slate400} />
            </Pressable>
          </View>

          {/* Messages list */}
          <ScrollView
            ref={scrollRef}
            style={styles.messagesList}
            contentContainerStyle={styles.messagesContent}
          >
            {messages.map((m) => {
              const isUser = m.role === "user";
              return (
                <View
                  key={m.id}
                  style={[
                    styles.messageRow,
                    isUser ? styles.messageRowUser : styles.messageRowAssistant,
                  ]}
                >
                  {!isUser && (
                    <View style={styles.assistantAvatar}>
                      <Ionicons name="sparkles" size={14} color={colors.cyan400} />
                    </View>
                  )}
                  <View
                    style={[
                      styles.bubble,
                      isUser
                        ? styles.bubbleUser
                        : m.isError
                        ? styles.bubbleError
                        : styles.bubbleAssistant,
                    ]}
                  >
                    <Text
                      style={[
                        styles.bubbleText,
                        isUser ? styles.bubbleTextUser : styles.bubbleTextAssistant,
                      ]}
                    >
                      {m.text}
                    </Text>

                    {m.citations && m.citations.length > 0 && (
                      <View style={styles.citationsContainer}>
                        {m.citations.map((c, i) => (
                          <View key={i} style={styles.citationBadge}>
                            <Ionicons name="document-text-outline" size={12} color={colors.indigo600} />
                            <Text style={styles.citationText}>
                              {c.title} {c.page ? `(p. ${c.page})` : ""}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}

                    <Text
                      style={[
                        styles.timestamp,
                        isUser ? styles.timestampUser : styles.timestampAssistant,
                      ]}
                    >
                      {m.timestamp}
                    </Text>
                  </View>
                </View>
              );
            })}

            {isAsking && (
              <View style={styles.thinkingRow}>
                <ActivityIndicator size="small" color={colors.indigo600} />
                <Text style={styles.thinkingText}>NEXAURA is reasoning across documents…</Text>
              </View>
            )}
          </ScrollView>

          {/* Quick Suggestions */}
          <View style={styles.suggestionsRow}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {SUGGESTIONS.map((item, idx) => (
                <Pressable
                  key={idx}
                  onPress={() => handleSend(item)}
                  disabled={isAsking}
                  style={styles.suggestionChip}
                >
                  <Text style={styles.suggestionText}>{item}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Input Bar */}
          <View style={styles.inputContainer}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask NEXAURA about your documents…"
              placeholderTextColor={colors.slate400}
              style={styles.textInput}
              returnKeyType="send"
              onSubmitEditing={() => handleSend(input)}
              editable={!isAsking}
            />
            <Pressable
              onPress={() => handleSend(input)}
              disabled={!input.trim() || isAsking}
              style={[
                styles.sendButton,
                (!input.trim() || isAsking) && styles.sendButtonDisabled,
              ]}
            >
              <Ionicons name="arrow-up" size={18} color={colors.white} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    justifyContent: "flex-end",
  },
  sheetContainer: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: "82%",
    paddingBottom: Platform.OS === "ios" ? 28 : 16,
    overflow: "hidden",
  },
  header: {
    backgroundColor: colors.slate950,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  brandBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.white,
    letterSpacing: 0.5,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#10b981",
  },
  liveBadgeText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#34d399",
  },
  brandSubtitle: {
    fontSize: 11,
    color: colors.slate400,
    marginTop: 2,
  },
  closeButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  messagesList: {
    flex: 1,
    backgroundColor: colors.slate50,
  },
  messagesContent: {
    padding: 16,
    gap: 12,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  messageRowUser: {
    justifyContent: "flex-end",
  },
  messageRowAssistant: {
    justifyContent: "flex-start",
  },
  assistantAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.slate900,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  bubble: {
    maxWidth: "82%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  bubbleUser: {
    backgroundColor: colors.indigo600,
    borderBottomRightRadius: 4,
  },
  bubbleAssistant: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderBottomLeftRadius: 4,
  },
  bubbleError: {
    backgroundColor: colors.red50,
    borderWidth: 1,
    borderColor: colors.red200,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  bubbleTextUser: {
    color: colors.white,
  },
  bubbleTextAssistant: {
    color: colors.slate900,
  },
  citationsContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    gap: 4,
  },
  citationBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.indigo50,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  citationText: {
    fontSize: 11,
    color: colors.indigo700,
    fontWeight: "500",
  },
  timestamp: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: "flex-end",
  },
  timestampUser: {
    color: "rgba(255, 255, 255, 0.75)",
  },
  timestampAssistant: {
    color: colors.slate400,
  },
  thinkingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  thinkingText: {
    fontSize: 12,
    color: colors.indigo600,
    fontWeight: "500",
  },
  suggestionsRow: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  suggestionChip: {
    backgroundColor: colors.slate100,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  suggestionText: {
    fontSize: 12,
    color: colors.slate700,
    fontWeight: "500",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: colors.white,
    gap: 8,
  },
  textInput: {
    flex: 1,
    height: 44,
    backgroundColor: colors.slate100,
    borderRadius: 22,
    paddingHorizontal: 16,
    fontSize: 14,
    color: colors.slate900,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.indigo600,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    backgroundColor: colors.slate300,
  },
});
