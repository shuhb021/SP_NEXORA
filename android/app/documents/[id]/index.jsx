import { useState, useMemo, useEffect } from "react";
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getDocument } from "../../../src/api/client";
import { Button } from "../../../src/components/Button";
import { ConfidenceBadge, DeadlineBadge } from "../../../src/components/Badge";
import { AgentChat } from "../../../src/components/AgentChat";
import { colors, radius } from "../../../src/theme/colors";

export default function DocumentReviewScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [doc, setDoc] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeClaimIndex, setActiveClaimIndex] = useState(0);
  const [verifiedClaimIds, setVerifiedClaimIds] = useState(new Set());

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setActiveClaimIndex(0);
    setVerifiedClaimIds(new Set());
    getDocument(id)
      .then((data) => {
        if (!cancelled) setDoc(data);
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

  const claim = doc?.claims?.[activeClaimIndex];
  const isVerified = claim && verifiedClaimIds.has(claim.id);

  const handleVerify = () => {
    if (!claim) return;
    setVerifiedClaimIds((prev) => new Set(prev).add(claim.id));
  };

  const textParts = useMemo(() => {
    if (!doc) return [];
    if (!isVerified || !claim) return [{ text: doc.extractedText, highlighted: false }];
    const idx = doc.extractedText.indexOf(claim.sourceText);
    if (idx === -1) return [{ text: doc.extractedText, highlighted: false }];
    return [
      { text: doc.extractedText.slice(0, idx), highlighted: false },
      { text: doc.extractedText.slice(idx, idx + claim.sourceText.length), highlighted: true },
      { text: doc.extractedText.slice(idx + claim.sourceText.length), highlighted: false },
    ];
  }, [doc, claim, isVerified]);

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

  const hasClaims = doc.claims && doc.claims.length > 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, gap: 16 }}>
      <View>
        <Text style={styles.eyebrow}>{doc.type}</Text>
        <Text style={styles.title}>{doc.title}</Text>
      </View>
      {doc.deadline && <DeadlineBadge date={doc.deadline} />}

      {/* AI summary card */}
      {hasClaims && (
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardHeader}>Plain-English summary</Text>
            <Text style={styles.claimCounter}>
              Claim {activeClaimIndex + 1} of {doc.claims.length}
            </Text>
          </View>

          <Text style={styles.claimStatement}>{claim.statement}</Text>

          <View style={{ marginTop: 12, marginBottom: 16 }}>
            <ConfidenceBadge confidence={claim.confidence} />
          </View>

          <Button
            variant={isVerified ? "secondary" : "primary"}
            onPress={handleVerify}
            disabled={isVerified}
          >
            <Ionicons
              name={isVerified ? "checkmark" : "search"}
              size={16}
              color={isVerified ? colors.ink800 : colors.white}
            />
            {isVerified ? "Verified against document" : "Verify against the document"}
          </Button>

          {isVerified && (
            <View style={styles.citationTag}>
              <Text style={styles.citationTagText}>
                Paragraph {claim.sourceParagraph}, line {claim.sourceLine}
              </Text>
            </View>
          )}

          <View style={styles.claimNav}>
            <Pressable
              disabled={activeClaimIndex === 0}
              onPress={() => setActiveClaimIndex((i) => Math.max(0, i - 1))}
              style={{ opacity: activeClaimIndex === 0 ? 0.3 : 1, flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Ionicons name="chevron-back" size={16} color={colors.ink700} />
              <Text style={styles.navText}>Previous</Text>
            </Pressable>
            <Pressable
              disabled={activeClaimIndex === doc.claims.length - 1}
              onPress={() => setActiveClaimIndex((i) => Math.min(doc.claims.length - 1, i + 1))}
              style={{ opacity: activeClaimIndex === doc.claims.length - 1 ? 0.3 : 1, flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Text style={styles.navText}>Next claim</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.ink700} />
            </Pressable>
          </View>
        </View>
      )}

      {/* Original document card */}
      {doc.extractedText && (
        <View style={styles.card}>
          <Text style={styles.cardHeader}>
            Original document{doc.pages ? ` · ${doc.pages} page${doc.pages > 1 ? "s" : ""}` : ""}
          </Text>
          <ScrollView style={styles.docScroll} nestedScrollEnabled>
            <Text style={styles.docText}>
              {textParts.map((part, i) =>
                part.highlighted ? (
                  <Text key={i} style={styles.highlight}>
                    {part.text}
                  </Text>
                ) : (
                  <Text key={i}>{part.text}</Text>
                )
              )}
            </Text>
          </ScrollView>
        </View>
      )}

      <AgentChat doc={doc} />

      <Button onPress={() => router.push(`/documents/${doc.id}/plan`)} style={{ marginBottom: 12 }}>
        Go to action plan
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  centerContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.paper },
  emptyText: { padding: 24, color: colors.ink600 },
  eyebrow: { fontSize: 12, fontWeight: "600", color: colors.teal600, textTransform: "uppercase", letterSpacing: 0.5 },
  title: { fontSize: 20, fontWeight: "600", color: colors.ink900, marginTop: 2 },
  card: {
    borderWidth: 1,
    borderColor: colors.ink200,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    padding: 18,
  },
  cardHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  cardHeader: { fontSize: 12, fontWeight: "600", color: colors.ink500, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 10 },
  claimCounter: { fontSize: 11, color: colors.ink400 },
  claimStatement: { fontFamily: undefined, fontSize: 18, lineHeight: 26, color: colors.ink900, fontStyle: "italic" },
  citationTag: {
    alignSelf: "flex-start",
    backgroundColor: colors.teal50,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 12,
  },
  citationTagText: { fontSize: 11, fontWeight: "600", color: colors.teal700 },
  claimNav: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.ink100,
    marginTop: 18,
    paddingTop: 14,
  },
  navText: { fontSize: 13, fontWeight: "500", color: colors.ink700 },
  docScroll: { maxHeight: 260, backgroundColor: colors.ink50, borderRadius: radius.card, padding: 12 },
  docText: { fontFamily: "Courier", fontSize: 12.5, lineHeight: 19, color: colors.ink800 },
  highlight: { backgroundColor: colors.teal200, color: colors.ink900 },
});
