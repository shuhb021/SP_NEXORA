import { useEffect, useState } from "react";
import { View, Text, TextInput, StyleSheet, ActivityIndicator, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button } from "../src/components/Button";
import { colors, radius } from "../src/theme/colors";
import { useAuth } from "../src/auth/AuthContext";
import { getMe, updateMe, changePassword, deleteMe } from "../src/api/client";

export default function ProfileScreen() {
  const { updateUser, logout } = useAuth();
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [nameStatus, setNameStatus] = useState(null); // { type: 'success' | 'error', message }
  const [isSavingName, setIsSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeleteConfirming, setIsDeleteConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getMe()
      .then((data) => {
        if (cancelled) return;
        setEmail(data.email);
        setName(data.name || "");
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || "Failed to load your profile.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveName = async () => {
    setNameStatus(null);
    setIsSavingName(true);
    try {
      const updated = await updateMe({ name });
      await updateUser(updated);
      setNameStatus({ type: "success", message: "Name updated." });
    } catch (err) {
      setNameStatus({ type: "error", message: err.message || "Failed to update name." });
    } finally {
      setIsSavingName(false);
    }
  };

  const handleChangePassword = async () => {
    setPasswordStatus(null);
    setIsSavingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setPasswordStatus({ type: "success", message: "Password changed." });
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setPasswordStatus({ type: "error", message: err.message || "Failed to change password." });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await deleteMe();
      await logout();
      router.replace("/login");
    } catch (err) {
      setDeleteError(err.message || "Failed to delete your account. Please try again.");
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator color={colors.teal600} />
        <Text style={styles.emptyText}>Loading…</Text>
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.centerContainer}>
        <Text style={[styles.emptyText, { color: colors.red700 }]}>{loadError}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, gap: 16 }}>
      <View>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.subtitle}>Manage your account details.</Text>
      </View>

      {/* Account info */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Ionicons name="person-circle-outline" size={18} color={colors.teal600} />
          <Text style={styles.cardHeader}>Account</Text>
        </View>

        <Text style={styles.label}>Email</Text>
        <TextInput
          value={email}
          editable={false}
          style={[styles.input, styles.inputDisabled]}
        />

        <Text style={styles.label}>Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          style={styles.input}
          placeholder="Jane Doe"
          placeholderTextColor={colors.ink400}
        />

        {nameStatus && (
          <Text style={[styles.statusText, { color: nameStatus.type === "success" ? colors.teal700 : colors.red700 }]}>
            {nameStatus.message}
          </Text>
        )}

        <Button onPress={handleSaveName} disabled={isSavingName} style={{ marginTop: 4 }}>
          {isSavingName ? "Saving…" : "Save name"}
        </Button>
      </View>

      {/* Change password */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Ionicons name="key-outline" size={18} color={colors.teal600} />
          <Text style={styles.cardHeader}>Change password</Text>
        </View>

        <Text style={styles.label}>Current password</Text>
        <TextInput
          value={currentPassword}
          onChangeText={setCurrentPassword}
          style={styles.input}
          placeholder="••••••••"
          placeholderTextColor={colors.ink400}
          secureTextEntry
        />

        <Text style={styles.label}>New password</Text>
        <TextInput
          value={newPassword}
          onChangeText={setNewPassword}
          style={styles.input}
          placeholder="At least 8 characters"
          placeholderTextColor={colors.ink400}
          secureTextEntry
        />

        {passwordStatus && (
          <Text style={[styles.statusText, { color: passwordStatus.type === "success" ? colors.teal700 : colors.red700 }]}>
            {passwordStatus.message}
          </Text>
        )}

        <Button
          onPress={handleChangePassword}
          disabled={isSavingPassword || !currentPassword || newPassword.length < 8}
          style={{ marginTop: 4 }}
        >
          {isSavingPassword ? "Changing…" : "Change password"}
        </Button>
      </View>

      {/* Danger zone */}
      <View style={[styles.card, styles.dangerCard]}>
        <View style={styles.cardHeaderRow}>
          <Ionicons name="trash-outline" size={18} color={colors.red600} />
          <Text style={[styles.cardHeader, { color: colors.red700 }]}>Delete account</Text>
        </View>
        <Text style={styles.dangerText}>
          This permanently deletes your account and every document you've uploaded. This cannot
          be undone.
        </Text>

        {!isDeleteConfirming ? (
          <Button
            variant="outline"
            onPress={() => setIsDeleteConfirming(true)}
            style={{ borderColor: colors.red200 }}
          >
            Delete my account
          </Button>
        ) : (
          <View style={styles.confirmBox}>
            <Text style={styles.confirmText}>
              Type <Text style={{ fontWeight: "700" }}>DELETE</Text> to confirm. This is
              irreversible.
            </Text>
            <TextInput
              value={deleteConfirmText}
              onChangeText={setDeleteConfirmText}
              style={styles.input}
              placeholder="DELETE"
              placeholderTextColor={colors.ink400}
              autoCapitalize="characters"
            />
            {deleteError && <Text style={styles.inlineError}>{deleteError}</Text>}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button
                onPress={handleDeleteAccount}
                disabled={deleteConfirmText !== "DELETE" || isDeleting}
                style={{ flex: 1, backgroundColor: colors.red600 }}
              >
                {isDeleting ? "Deleting…" : "Permanently delete"}
              </Button>
              <Button
                variant="ghost"
                onPress={() => {
                  setIsDeleteConfirming(false);
                  setDeleteConfirmText("");
                  setDeleteError(null);
                }}
                style={{ flex: 1 }}
              >
                Cancel
              </Button>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  centerContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.paper },
  emptyText: { padding: 24, color: colors.ink600 },
  title: { fontSize: 22, fontWeight: "600", color: colors.ink900 },
  subtitle: { fontSize: 13, color: colors.ink600, marginTop: 4 },
  card: {
    borderWidth: 1,
    borderColor: colors.ink200,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    padding: 16,
    gap: 10,
  },
  dangerCard: { borderColor: colors.red200, backgroundColor: colors.red50 },
  cardHeaderRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  cardHeader: { fontSize: 12, fontWeight: "600", color: colors.ink500, textTransform: "uppercase", letterSpacing: 0.4 },
  dangerText: { fontSize: 13, color: colors.red700, lineHeight: 19 },
  label: { fontSize: 13, fontWeight: "600", color: colors.ink700, marginBottom: -2 },
  input: {
    borderWidth: 1,
    borderColor: colors.ink300,
    borderRadius: radius.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink900,
    backgroundColor: colors.white,
  },
  inputDisabled: { backgroundColor: colors.ink50, color: colors.ink500 },
  statusText: { fontSize: 13 },
  confirmBox: {
    borderWidth: 1,
    borderColor: colors.red200,
    backgroundColor: colors.white,
    borderRadius: radius.card,
    padding: 12,
    gap: 10,
  },
  confirmText: { fontSize: 13, color: colors.red700, lineHeight: 19 },
  inlineError: { fontSize: 12, color: colors.red700 },
});
