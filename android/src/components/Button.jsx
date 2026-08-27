import { Pressable, Text, StyleSheet } from "react-native";
import { colors, radius } from "../theme/colors";

const variants = {
  primary: { bg: colors.teal600, text: colors.white },
  secondary: { bg: colors.ink100, text: colors.ink800 },
  outline: { bg: "transparent", text: colors.ink800, border: colors.ink300 },
  ghost: { bg: "transparent", text: colors.teal700 },
};

export function Button({ variant = "primary", onPress, disabled, children, style }) {
  const v = variants[variant];
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: v.bg,
          borderColor: v.border ?? "transparent",
          borderWidth: v.border ? 1 : 0,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: v.text }]}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  text: {
    fontSize: 14,
    fontWeight: "600",
  },
});
