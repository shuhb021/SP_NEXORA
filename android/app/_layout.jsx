import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../src/theme/colors";

function HeaderActions() {
  const router = useRouter();
  return (
    <Pressable onPress={() => router.push("/documents")} style={{ paddingHorizontal: 4 }}>
      <Ionicons name="time-outline" size={22} color={colors.ink700} />
    </Pressable>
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

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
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
          options={{ title: "Upload", headerRight: () => <HeaderActions />, headerLeft: () => <ScopeAction /> }}
        />
        <Stack.Screen name="documents/index" options={{ title: "History" }} />
        <Stack.Screen name="documents/[id]/index" options={{ title: "Document" }} />
        <Stack.Screen name="documents/[id]/plan" options={{ title: "Action plan" }} />
        <Stack.Screen name="scope" options={{ title: "Scope" }} />
      </Stack>
    </SafeAreaProvider>
  );
}
