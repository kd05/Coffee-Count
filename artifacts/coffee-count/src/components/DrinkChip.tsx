import React from "react";
import { TouchableOpacity, Text, StyleSheet, Platform } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { DrinkPreset } from "@/src/types";
import { useColors } from "@/hooks/useColors";
import { spacing, fontSize } from "@/src/theme/tokens";
import * as Haptics from "expo-haptics";

interface DrinkChipProps {
  preset: DrinkPreset;
  onPress: (preset: DrinkPreset) => void;
  selected?: boolean;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export function DrinkChip({ preset, onPress, selected }: DrinkChipProps) {
  const colors = useColors();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSpring(0.92, { damping: 10, stiffness: 300 }, () => {
      scale.value = withSpring(1, { damping: 12, stiffness: 200 });
    });
    if (Platform.OS !== "web") {
      Haptics.selectionAsync();
    }
    onPress(preset);
  };

  return (
    <AnimatedTouchable
      style={[
        styles.chip,
        animatedStyle,
        {
          backgroundColor: selected ? colors.primary : colors.secondary,
          borderColor: selected ? colors.primary : colors.border,
        },
      ]}
      onPress={handlePress}
      activeOpacity={0.8}
    >
      <Text
        style={[
          styles.label,
          {
            color: selected ? colors.primaryForeground : colors.foreground,
          },
        ]}
      >
        {preset.label}
      </Text>
      <Text
        style={[
          styles.caffeine,
          {
            color: selected
              ? colors.primaryForeground
              : colors.mutedForeground,
          },
        ]}
      >
        {preset.caffeinemg}mg
      </Text>
    </AnimatedTouchable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderRadius: 100,
    borderWidth: 1,
  },
  label: {
    fontSize: fontSize.sm,
    fontFamily: "Inter_600SemiBold",
  },
  caffeine: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_400Regular",
  },
});
