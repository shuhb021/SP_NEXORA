import { View, Text, StyleSheet, FlatList, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { documents } from "../../src/data/mockDocuments";
import { StatusBadge } from "../../src/components/Badge";
import { Button } from "../../src/components/Button";
import { colors, radius } from "../../src/theme/colors";

function formatDate(date) {
  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function DocumentListScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Your documents</Text>
          <Text style={styles.subtitle}>Every document you've uploaded, and where it stands.</Text>
        </View>
      </View>

      <Button onPress={() => router.push("/")} style={{ marginBottom: 20 }}>
        <Ionicons name="add" size={16} color={colors.white} /> Upload new
      </Button>

      <FlatList
        data={documents}
        keyExtractor={(d) => d.id}
        contentContainerStyle={{ gap: 1 }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/documents/${item.id}`)}
            style={styles.row}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="document-text-outline" size={18} color={colors.teal600} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.docTitle} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.docMeta}>
                {item.type} · Uploaded {formatDate(item.uploadedAt)}
              </Text>
            </View>
            <StatusBadge status={item.status} />
            <Ionicons name="chevron-forward" size={18} color={colors.ink400} />
          </Pressable>
        )}
        style={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  headerRow: { marginBottom: 4 },
  title: { fontSize: 22, fontWeight: "600", color: colors.ink900 },
  subtitle: { fontSize: 13, color: colors.ink600, marginTop: 4 },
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
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.card,
    backgroundColor: colors.teal50,
    alignItems: "center",
    justifyContent: "center",
  },
  docTitle: { fontSize: 14, fontWeight: "600", color: colors.ink900 },
  docMeta: { fontSize: 12, color: colors.ink500, marginTop: 2 },
});
