import { useEffect, useState } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Pressable, View, Text, ActivityIndicator, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../src/theme/colors";
import { AuthProvider, useAuth } from "../src/auth/AuthContext";

const REQUIRE_LOGIN = true;

function HeaderActions() {
  const router = useRouter();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      <Pressable onPress={() => router.push("/documents")} style={{ paddingHorizontal: 4 }}>
        <Ionicons name="time-outline" size={22} color={colors.ink700} />
      </Pressable>
      <Pressable onPress={() => router.push("/profile")} style={{ paddingHorizontal: 4 }}>
        <Ionicons name="person-circle-outline" size={22} color={colors.ink700} />
      </Pressable>
    </View>
  );
}

function ScopeAction() {
  const router = useRouter();
  return (
    <Pressable onPress={() => router.push("/scope")} style={{ paddingHorizontal: 4 }}>
      <Ionicons name="information-circle-outline" size={22} color={colors.ink700} />
    </Pressable>
  );
}

function LogoutAction() {
  const { logout } = useAuth();
  const router = useRouter();
  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };
  return (
    <Pressable onPress={handleLogout} style={{ paddingHorizontal: 4 }}>
      <Ionicons name="log-out-outline" size={22} color={colors.ink700} />
    </Pressable>
  );
}

// Redirects between the auth screens and the app based on session state.
// Runs after AuthContext finishes hydrating from SecureStore.
function AuthGate({ children }) {
  const { user, isLoading, signup } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const [isBootstrapping, setIsBootstrapping] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    const inAuthGroup = segments[0] === "login" || segments[0] === "signup";

    if (!REQUIRE_LOGIN) {
      // Auto-provision a throwaway demo account so every screen still hits
      // the real backend with a valid session, without showing the login UI.
      if (!user && !isBootstrapping) {
        setIsBootstrapping(true);
        const email = `demo-${Date.now()}@example.com`;
        signup(email, "password123", "Demo User")
          .catch(() => {})
          .finally(() => setIsBootstrapping(false));
      }
      return;
    }

    if (!user && !inAuthGroup) {
      router.replace("/login");
    } else if (user && inAuthGroup) {
      router.replace("/");
    }
  }, [user, isLoading, segments, router, isBootstrapping, signup]);

  if (isLoading || (!REQUIRE_LOGIN && !user)) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.teal600} />
        <Text style={styles.splashText}>Loading…</Text>
      </View>
    );
  }

  return children;
}

function RootStack() {
  return (
    <AuthGate>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.paper },
          headerShadowVisible: false,
          headerTintColor: colors.ink900,
          headerTitleStyle: { color: colors.ink900, fontWeight: "600" },
          contentStyle: { backgroundColor: colors.paper },
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: "Dashboard",
            headerRight: () => <HeaderActions />,
            headerLeft: () => <ScopeAction />,
          }}
        />
        <Stack.Screen
          name="upload"
          options={{
            title: "Upload",
            headerRight: REQUIRE_LOGIN ? () => <LogoutAction /> : undefined,
          }}
        />
        <Stack.Screen
          name="documents/index"
          options={{
            title: "History",
            headerRight: REQUIRE_LOGIN ? () => <LogoutAction /> : undefined,
          }}
        />
        <Stack.Screen name="documents/[id]/index" options={{ title: "Document" }} />
        <Stack.Screen name="documents/[id]/plan" options={{ title: "Action plan" }} />
        <Stack.Screen
          name="profile"
          options={{
            title: "Profile",
            headerRight: REQUIRE_LOGIN ? () => <LogoutAction /> : undefined,
          }}
        />
        <Stack.Screen name="scope" options={{ title: "Scope" }} />
        <Stack.Screen name="login" options={{ title: "Log in", headerShown: false }} />
        <Stack.Screen name="signup" options={{ title: "Sign up", headerShown: false }} />
      </Stack>
    </AuthGate>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <RootStack />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.paper, gap: 12 },
  splashText: { fontSize: 14, color: colors.ink600 },
});
