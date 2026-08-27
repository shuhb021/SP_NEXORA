import { useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { Button } from "../src/components/Button";
import { colors, radius } from "../src/theme/colors";
import { uploadDocument } from "../src/api/client";

export default function UploadScreen() {
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const [pendingMessage, setPendingMessage] = useState(null);
  const router = useRouter();

  const pickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/*"],
      });
      if (!result.canceled && result.assets?.[0]) {
        setFile(result.assets[0]);
        setError(null);
        setPendingMessage(null);
      }
    } catch {
      // picker cancelled or unavailable — no-op
    }
  };

  const handleContinue = async () => {
    if (!file) return;
    setIsUploading(true);
    setError(null);
    setPendingMessage(null);
    try {
      const result = await uploadDocument(file);
      if (result?.pending) {
        setPendingMessage(result.message);
        return;
      }
      router.push(`/documents/${result.id}`);
    } catch (err) {
      setError(err.message || "Something went wrong while uploading. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Upload a document to get started</Text>
      <Text style={styles.subtitle}>
        Insurance denials, eviction notices, benefits letters — we'll explain what it means, when
        you need to act, and exactly where in the document each answer comes from.
      </Text>

      <Pressable onPress={pickFile} style={styles.dropzone} disabled={isUploading}>
        <View style={styles.iconCircle}>
          {isUploading ? (
            <ActivityIndicator color={colors.teal600} />
          ) : (
            <Ionicons
              name={file ? "document-text-outline" : "cloud-upload-outline"}
              size={26}
              color={colors.teal600}
            />
          )}
        </View>
        {isUploading ? (
          <>
            <Text style={styles.dzTitle}>Analyzing {file?.name}…</Text>
            <Text style={styles.dzSubtitle}>This can take a moment</Text>
          </>
        ) : file ? (
          <>
            <Text style={styles.dzTitle}>{file.name}</Text>
            <Text style={styles.dzSubtitle}>Ready to process</Text>
          </>
        ) : (
          <>
            <Text style={styles.dzTitle}>Tap to choose a file</Text>
            <Text style={styles.dzSubtitle}>PDF or image, up to 10MB</Text>
          </>
        )}
      </Pressable>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {pendingMessage && (
        <View style={styles.pendingBox}>
          <Text style={styles.pendingText}>{pendingMessage}</Text>
          <Pressable onPress={() => router.push("/documents")} style={{ marginTop: 8 }}>
            <Text style={styles.pendingLink}>Browse your documents instead →</Text>
          </Pressable>
        </View>
      )}

      <Button onPress={handleContinue} disabled={!file || isUploading} style={{ marginTop: 24 }}>
        {isUploading ? "Analyzing…" : "Analyze document"}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: "center" },
  title: { fontSize: 24, fontWeight: "600", color: colors.ink900, textAlign: "center", marginBottom: 10 },
  subtitle: { fontSize: 14, color: colors.ink600, textAlign: "center", lineHeight: 21, marginBottom: 28 },
  dropzone: {
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.ink300,
    borderRadius: radius.card,
    paddingVertical: 48,
    alignItems: "center",
    backgroundColor: colors.white,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.teal50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  dzTitle: { fontSize: 15, fontWeight: "600", color: colors.ink900, textAlign: "center", paddingHorizontal: 24 },
  dzSubtitle: { fontSize: 13, color: colors.ink500, marginTop: 4 },
  errorBox: {
    backgroundColor: colors.red50,
    borderColor: colors.red200,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: 12,
    marginTop: 16,
  },
  errorText: { color: colors.red700, fontSize: 13 },
  pendingBox: {
    backgroundColor: colors.teal50,
    borderColor: colors.teal200,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: 12,
    marginTop: 16,
  },
  pendingText: { color: colors.teal700, fontSize: 13, lineHeight: 19 },
  pendingLink: { color: colors.teal700, fontSize: 13, fontWeight: "600" },
});
