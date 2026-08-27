import { useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { Button } from "../src/components/Button";
import { colors, radius } from "../src/theme/colors";
import { documents } from "../src/data/mockDocuments";

export default function UploadScreen() {
  const [fileName, setFileName] = useState(null);
  const router = useRouter();

  const pickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/*"],
      });
      if (!result.canceled && result.assets?.[0]) {
        setFileName(result.assets[0].name);
      }
    } catch {
      // picker cancelled or unavailable — no-op
    }
  };

  const goToSample = () => router.push(`/documents/${documents[0].id}`);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Upload a document to get started</Text>
      <Text style={styles.subtitle}>
        Insurance denials, eviction notices, benefits letters — we'll explain what it means, when
        you need to act, and exactly where in the document each answer comes from.
      </Text>

      <Pressable onPress={pickFile} style={styles.dropzone}>
        <View style={styles.iconCircle}>
          <Ionicons name={fileName ? "document-text-outline" : "cloud-upload-outline"} size={26} color={colors.teal600} />
        </View>
        {fileName ? (
          <>
            <Text style={styles.dzTitle}>{fileName}</Text>
            <Text style={styles.dzSubtitle}>Ready to process</Text>
          </>
        ) : (
          <>
            <Text style={styles.dzTitle}>Tap to choose a file</Text>
            <Text style={styles.dzSubtitle}>PDF or image, up to 10MB</Text>
          </>
        )}
      </Pressable>

      <Button onPress={goToSample} disabled={!fileName} style={{ marginTop: 24 }}>
        Analyze document
      </Button>

      {!fileName && (
        <Pressable onPress={goToSample} style={{ marginTop: 16 }}>
          <Text style={styles.sampleLink}>
            No file handy? <Text style={styles.sampleLinkAccent}>Try a sample document</Text>
          </Text>
        </Pressable>
      )}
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
  dzTitle: { fontSize: 15, fontWeight: "600", color: colors.ink900 },
  dzSubtitle: { fontSize: 13, color: colors.ink500, marginTop: 4 },
  sampleLink: { textAlign: "center", fontSize: 13, color: colors.ink500 },
  sampleLinkAccent: { color: colors.teal700, fontWeight: "600", textDecorationLine: "underline" },
});
