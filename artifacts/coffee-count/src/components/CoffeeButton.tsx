import React, { useCallback } from "react";
import { TouchableOpacity, StyleSheet, View, Platform } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";
import { shadow } from "@/src/theme/tokens";
import * as Haptics from "expo-haptics";

interface CoffeeButtonProps {
  onPress: () => void;
  size?: number;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export function CoffeeButton({ onPress, size = 160 }: CoffeeButtonProps) {
  const colors = useColors();
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { rotate: `${rotation.value}deg` },
    ],
  }));

  const handlePress = useCallback(() => {
    scale.value = withSequence(
      withSpring(0.9, { damping: 10, stiffness: 400 }),
      withSpring(1.08, { damping: 12, stiffness: 300 }),
      withSpring(1, { damping: 14, stiffness: 250 })
    );
    rotation.value = withSequence(
      withTiming(-3, { duration: 60 }),
      withTiming(3, { duration: 80 }),
      withSpring(0, { damping: 15, stiffness: 200 })
    );
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    onPress();
  }, [onPress]);

  return (
    <AnimatedTouchable
      style={[
        styles.button,
        animatedStyle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.primary,
          ...shadow.lg,
        },
      ]}
      onPress={handlePress}
      activeOpacity={0.9}
    >
      <View style={styles.inner}>
        <View style={[styles.cupBody, { borderColor: colors.primaryForeground }]}>
          <View style={[styles.steam, { borderColor: colors.primaryForeground, opacity: 0.7 }]} />
          <View style={[styles.steamMid, { borderColor: colors.primaryForeground, opacity: 0.5 }]} />
          <View style={[styles.cupHandle, { borderColor: colors.primaryForeground }]} />
          <View style={[styles.saucer, { borderColor: colors.primaryForeground }]} />
        </View>
      </View>
    </AnimatedTouchable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
  },
  inner: {
    alignItems: "center",
    justifyContent: "center",
  },
  cupBody: {
    width: 48,
    height: 38,
    borderWidth: 3,
    borderRadius: 4,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    alignItems: "center",
    justifyContent: "flex-end",
    position: "relative",
  },
  steam: {
    position: "absolute",
    top: -18,
    left: 8,
    width: 10,
    height: 12,
    borderLeftWidth: 2,
    borderRightWidth: 0,
    borderRadius: 8,
    borderTopWidth: 0,
    borderBottomWidth: 0,
    transform: [{ scaleY: 1.2 }],
  },
  steamMid: {
    position: "absolute",
    top: -22,
    left: 19,
    width: 10,
    height: 14,
    borderLeftWidth: 2,
    borderRightWidth: 0,
    borderRadius: 8,
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
  cupHandle: {
    position: "absolute",
    right: -14,
    top: 8,
    width: 14,
    height: 18,
    borderWidth: 3,
    borderRadius: 10,
    borderLeftWidth: 0,
  },
  saucer: {
    position: "absolute",
    bottom: -10,
    width: 58,
    height: 8,
    borderWidth: 3,
    borderRadius: 100,
  },
});
