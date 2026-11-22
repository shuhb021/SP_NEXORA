import React, { useEffect, useRef } from "react";
import { View, Animated, Easing, StyleSheet, Pressable } from "react-native";
import { colors } from "../theme/colors";

const orbSource = require("../../assets/orb_clean.png");

export function NexaOrb({ size = "lg", onPress, state = "idle", style }) {
  const spinAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const dims =
    size === "sm"
      ? 36
      : size === "md"
      ? 52
      : size === "xl"
      ? 96
      : 70;

  useEffect(() => {
    // Continuous rotation
    const spinLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: state === "thinking" ? 4000 : 12000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinLoop.start();

    // Subtle breathing pulse
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1.0,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    return () => {
      spinLoop.stop();
      pulseLoop.stop();
    };
  }, [state, spinAnim, pulseAnim]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const auraColor =
    state === "thinking"
      ? "rgba(245, 158, 11, 0.45)"
      : state === "listening"
      ? "rgba(16, 185, 129, 0.45)"
      : "rgba(56, 189, 248, 0.45)";

  const content = (
    <View style={[styles.container, { width: dims, height: dims }, style]}>
      {/* Dynamic Glow Halo */}
      <Animated.View
        style={[
          styles.glowHalo,
          {
            width: dims * 1.18,
            height: dims * 1.18,
            borderRadius: dims,
            backgroundColor: auraColor,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      />
      {/* Rotating Orb Asset */}
      <Animated.Image
        source={orbSource}
        style={[
          styles.orbImage,
          {
            width: dims,
            height: dims,
            transform: [{ rotate: spin }, { scale: pulseAnim }],
          },
        ]}
        resizeMode="contain"
      />
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}>
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  glowHalo: {
    position: "absolute",
    opacity: 0.8,
  },
  orbImage: {
    shadowColor: colors.cyan400,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
  },
});
