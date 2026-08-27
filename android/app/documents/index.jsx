import { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator, TextInput } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { StatusBadge } from "../../src/components/Badge";
import { Button } from "../../src/components/Button";
import { colors, radius } from "../../src/theme/colors";
import { listDocuments, renameDocument, deleteDocument } from "../../src/api/client";

function formatDate(date) {
  if (!date) return "unknown date";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function DocumentListScreen() {
  const router = useRouter();
  const [documents, setDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [isSavingRename, setIsSavingRename] = useState(false);
  const [renameError, setRenameError] = useState(null);

  const [confirmingDeleteId, setConfirmingDeleteId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // Refetch every time this screen gains focus (e.g. after uploading a new
  // document and navigating back), not just on first mount.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setIsLoading(true);
      setError(null);
      listDocuments()
        .then((docs) => {
          if (!cancelled) setDocuments(docs);
        })
        .catch((err) => {
          if (!cancelled) setError(err.message || "Failed to load documents.");
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const startRename = (doc) => {
    setRenamingId(doc.id);
    setRenameValue(doc.title);
    setRenameError(null);
  };

  const cancelRename = () => {
    setRenamingId(null);
    setRenameValue("");
    setRenameError(null);
  };

  const saveRename = async (id) => {
    const title = renameValue.trim();
    if (!title) {
      setRenameError("Title can't be empty.");
      return;
    }
    setIsSavingRename(true);
    setRenameError(null);
    try {
      const updated = await renameDocument(id, title);
      setDocuments((prev) => prev.map((d) => (d.id === id ? updated : d)));
      setRenamingId(null);
      setRenameValue("");
    } catch (err) {
      setRenameError(err.message || "Failed to rename document.");
    } finally {
      setIsSavingRename(false);
    }
  };

  const confirmDelete = async (id) => {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      setConfirmingDeleteId(null);
    } catch (err) {
      setDeleteError(err.message || "Failed to delete document.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Your documents</Text>
          <Text style={styles.subtitle}>Every document you've uploaded, and where it stands.</Text>
        </View>
      </View>

      <Button onPress={() => router.push("/upload")} style={{ marginBottom: 20 }}>
        <Ionicons name="add" size={16} color={colors.white} /> Upload new
      </Button>

      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color={colors.teal600} />
          <Text style={styles.centerText}>Loading…</Text>
        </View>
      ) : error ? (
        <View style={[styles.centerBox, styles.errorBox]}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : documents.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.centerText}>No documents yet. Upload one to get started.</Text>
        </View>
      ) : (
        <FlatList
          data={documents}
          keyExtractor={(d) => String(d.id)}
          contentContainerStyle={{ gap: 1 }}
          renderItem={({ item }) => {
            const isRenaming = renamingId === item.id;
            const isConfirmingDelete = confirmingDeleteId === item.id;
            return (
              <View style={styles.rowWrap}>
                <View style={styles.row}>
                  <View style={styles.iconCircle}>
                    <Ionicons name="document-text-outline" size={18} color={colors.teal600} />
                  </View>

                  {isRenaming ? (
                    <View style={{ flex: 1 }}>
                      <View style={styles.renameRow}>
                        <TextInput
                          autoFocus
                          value={renameValue}
                          onChangeText={setRenameValue}
                          style={styles.renameInput}
                          onSubmitEditing={() => saveRename(item.id)}
                          returnKeyType="done"
                          editable={!isSavingRename}
                        />
                        <Pressable
                          onPress={() => saveRename(item.id)}
                          disabled={isSavingRename}
                          style={[styles.iconButton, styles.iconButtonPrimary]}
                        >
                          <Ionicons name="checkmark" size={16} color={colors.white} />
                        </Pressable>
                        <Pressable onPress={cancelRename} style={styles.iconButton}>
                          <Ionicons name="close" size={16} color={colors.ink600} />
                        </Pressable>
                      </View>
                      {renameError && <Text style={styles.inlineError}>{renameError}</Text>}
                    </View>
                  ) : (
                    <Pressable style={{ flex: 1 }} onPress={() => router.push(`/documents/${item.id}`)}>
                      <Text style={styles.docTitle} numberOfLines={1}>{item.title}</Text>
                      <Text style={styles.docMeta}>
                        {item.type} · Uploaded {formatDate(item.createdAt)}
                      </Text>
                    </Pressable>
                  )}

                  {!isRenaming && (
                    <>
                      <StatusBadge status={item.status} />
                      <Pressable onPress={() => startRename(item)} style={styles.iconButton}>
                        <Ionicons name="pencil" size={15} color={colors.ink500} />
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          setConfirmingDeleteId(item.id);
                          setDeleteError(null);
                        }}
                        style={styles.iconButton}
                      >
                        <Ionicons name="trash-outline" size={15} color={colors.ink500} />
                      </Pressable>
                      <Pressable onPress={() => router.push(`/documents/${item.id}`)}>
                        <Ionicons name="chevron-forward" size={18} color={colors.ink400} />
                      </Pressable>
                    </>
                  )}
                </View>

                {isConfirmingDelete && (
                  <View style={styles.confirmBox}>
                    <Text style={styles.confirmText}>
                      Delete "{item.title}" permanently? This can't be undone.
                    </Text>
                    <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
                      <Button
                        variant="primary"
                        onPress={() => confirmDelete(item.id)}
                        disabled={isDeleting}
                        style={{ flex: 1, paddingVertical: 8, backgroundColor: colors.red600 }}
                      >
                        {isDeleting ? "Deleting…" : "Delete"}
                      </Button>
                      <Button
                        variant="ghost"
                        onPress={() => setConfirmingDeleteId(null)}
                        style={{ flex: 1, paddingVertical: 8 }}
                      >
                        Cancel
                      </Button>
                    </View>
                    {deleteError && <Text style={styles.inlineError}>{deleteError}</Text>}
                  </View>
                )}
              </View>
            );
          }}
          style={styles.list}
        />
      )}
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
  rowWrap: {
    borderBottomWidth: 1,
    borderBottomColor: colors.ink100,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: radius.card,
    alignItems: "center",
    justifyContent: "center",
  },
  iconButtonPrimary: { backgroundColor: colors.teal600 },
  renameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  renameInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.teal400,
    borderRadius: radius.card,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: colors.ink900,
  },
  inlineError: { fontSize: 12, color: colors.red700, marginTop: 6 },
  confirmBox: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.red200,
    backgroundColor: colors.red50,
    borderRadius: radius.card,
    padding: 12,
  },
  confirmText: { fontSize: 13, color: colors.red700, lineHeight: 18 },
  centerBox: {
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.ink200,
    borderRadius: radius.card,
    backgroundColor: colors.white,
  },
  centerText: { fontSize: 13, color: colors.ink600, textAlign: "center" },
  errorBox: { backgroundColor: colors.red50, borderColor: colors.red200 },
  errorText: { fontSize: 13, color: colors.red700, textAlign: "center" },
});
