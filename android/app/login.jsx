import { useState } from "react";
import { View, Text, TextInput, StyleSheet, Pressable, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../src/components/Button";
import { NexaOrb } from "../src/components/NexaOrb";
import { colors, radius } from "../src/theme/colors";
import { useAuth } from "../src/auth/AuthContext";

export default function LoginScreen() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      router.replace("/");
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.container}>
        <View style={styles.brandingHeader}>
          <NexaOrb size="md" />
          <Text style={styles.brandName}>NEXAURA</Text>
          <Text style={styles.brandTagline}>Beyond Information. Into Intelligence.</Text>
        </View>

        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Log in to continue where you left off.</Text>

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            placeholder="you@example.com"
            placeholderTextColor={colors.ink400}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor={colors.ink400}
            secureTextEntry
            textContentType="password"
          />
        </View>

        <Button
          onPress={handleSubmit}
          disabled={isSubmitting || !email || !password}
          style={{ marginTop: 8 }}
        >
          {isSubmitting ? "Logging in…" : "Log in"}
        </Button>

        <Pressable onPress={() => router.push("/signup")} style={{ marginTop: 20 }}>
          <Text style={styles.link}>
            Don't have an account? <Text style={styles.linkAccent}>Sign up</Text>
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: "center", backgroundColor: colors.paper },
  brandingHeader: { alignItems: "center", marginBottom: 20 },
  brandName: { fontSize: 20, fontWeight: "800", color: colors.slate900, marginTop: 10, letterSpacing: 0.5 },
  brandTagline: { fontSize: 12, color: colors.slate500, marginTop: 2, fontWeight: "500" },
  title: { fontSize: 24, fontWeight: "600", color: colors.ink900, textAlign: "center", marginBottom: 8 },
  subtitle: { fontSize: 14, color: colors.ink600, textAlign: "center", lineHeight: 21, marginBottom: 24 },
  errorBox: {
    backgroundColor: colors.red50,
    borderColor: colors.red200,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: 12,
    marginBottom: 16,
  },
  errorText: { color: colors.red700, fontSize: 13 },
  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: "600", color: colors.ink700, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.ink300,
    borderRadius: radius.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.ink900,
    backgroundColor: colors.white,
  },
  link: { textAlign: "center", fontSize: 13, color: colors.ink500 },
  linkAccent: { color: colors.teal700, fontWeight: "600", textDecorationLine: "underline" },
});
