import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  useAnimatedProps,
  useDerivedValue,
  withSpring,
} from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";
import { spacing, fontSize } from "@/src/theme/tokens";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ProgressRingProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  current: number;
  goal: number;
}

export function ProgressRing({
  progress,
  size = 140,
  strokeWidth = 10,
  current,
  goal,
}: ProgressRingProps) {
  const colors = useColors();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const animatedProgress = useDerivedValue(() => {
    return withSpring(Math.min(1, progress), {
      damping: 18,
      stiffness: 100,
    });
  }, [progress]);

  const animatedProps = useAnimatedProps(() => {
    const strokeDashoffset =
      circumference - animatedProgress.value * circumference;
    return { strokeDashoffset };
  });

  const isGoalMet = current >= goal;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.muted}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={isGoalMet ? colors.caramel : colors.primary}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          animatedProps={animatedProps}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.center}>
        <Text
          style={[styles.count, { color: colors.foreground }]}
          numberOfLines={1}
        >
          {current}
        </Text>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>
          of {goal}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  count: {
    fontSize: fontSize["3xl"],
    fontFamily: "Inter_700Bold",
    letterSpacing: -1,
  },
  label: {
    fontSize: fontSize.sm,
    fontFamily: "Inter_400Regular",
    marginTop: -2,
  },
});
