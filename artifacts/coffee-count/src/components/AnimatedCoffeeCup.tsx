import React, { useEffect } from "react";
import { View, StyleSheet, Platform } from "react-native";
import Svg, { Path, Circle, Ellipse, Defs, ClipPath, Rect, G } from "react-native-svg";
import Animated, {
  useSharedValue,
  useDerivedValue,
  useAnimatedProps,
  withRepeat,
  withTiming,
  withSpring,
  Easing,
  interpolate,
} from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

// Cup geometry
const CUP_W = 90;
const CUP_H = 78;
const WAVE_PTS = 10;

interface Props {
  current: number;
  goal: number;
}

export function AnimatedCoffeeCup({ current, goal }: Props) {
  const colors = useColors();

  const rawProgress = goal > 0 ? current / goal : 0;
  const isOver = current > goal && goal > 0;
  const isFull = current >= goal && goal > 0;
  const isEmpty = current === 0;

  // Animate fill level (clamped 0 → 1.3 to allow visible overflow)
  const fillLevel = useSharedValue(Math.min(rawProgress, 1.3));
  useEffect(() => {
    fillLevel.value = withSpring(Math.min(rawProgress, 1.3), {
      damping: 14,
      stiffness: 70,
    });
  }, [rawProgress]);

  // Continuous wave phase
  const phase = useSharedValue(0);
  useEffect(() => {
    phase.value = withRepeat(
      withTiming(Math.PI * 2, { duration: 2400, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  // Build the wave + liquid body path
  const liquidProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    if (fill <= 0.01) return { d: "M 0 0" };

    const p = phase.value;
    // Wave amplitude: bigger when nearly full or overflowing
    const amp = fill > 0.85 ? 5 : fill > 0.4 ? 3.5 : 2;
    // Y of the liquid surface from top of the cup rect
    const liquidTop = CUP_H * (1 - Math.min(fill, 1.0));
    // Allow overflow: clip at -8 so a sliver shows above rim
    const clampedTop = Math.max(liquidTop, -8);

    // Generate wavy top edge
    let d = "";
    for (let i = 0; i <= WAVE_PTS; i++) {
      const x = (i / WAVE_PTS) * CUP_W;
      const y = clampedTop + amp * Math.sin(p + (i / WAVE_PTS) * Math.PI * 2);
      if (i === 0) d = `M ${x.toFixed(1)},${y.toFixed(1)}`;
      else d += ` L ${x.toFixed(1)},${y.toFixed(1)}`;
    }
    // Close the path going down through the cup bottom
    d += ` L ${CUP_W},${CUP_H + 4} L 0,${CUP_H + 4} Z`;
    return { d };
  });

  // Overflow splash path (only when isOver)
  const overflowProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    if (fill <= 1.02) return { d: "M 0 0" };

    const p = phase.value;
    const excess = (fill - 1.0) * CUP_H;
    const amp = 5;
    const topY = -Math.min(excess, 16);

    let d = `M 0,0`;
    for (let i = 0; i <= WAVE_PTS; i++) {
      const x = (i / WAVE_PTS) * CUP_W;
      const y = topY + amp * Math.sin(p + 1.0 + (i / WAVE_PTS) * Math.PI * 2);
      d += ` L ${x.toFixed(1)},${y.toFixed(1)}`;
    }
    d += ` L ${CUP_W},0 Z`;
    return { d };
  });

  // Mouth smile/frown curve
  const mouthProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    // Over goal → frown; under → smile (bigger smile when fuller)
    const isOverGoal = fill > 1.02;
    const cx = CUP_W * 0.5;
    const my = CUP_H * 0.62;
    const spread = 12;
    const lift = isOverGoal ? -8 : 8 + fill * 4;
    const d = `M ${cx - spread},${my} Q ${cx},${(my + lift).toFixed(1)} ${cx + spread},${my}`;
    return { d };
  });

  // Eye positions — squint when over goal
  const eyeLProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    const isOverGoal = fill > 1.02;
    return {
      r: isOverGoal ? 2 : 3,
    };
  });
  const eyeRProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    const isOverGoal = fill > 1.02;
    return {
      r: isOverGoal ? 2 : 3,
    };
  });

  // Steam bob animation (shown when full)
  const steamPhase = useSharedValue(0);
  useEffect(() => {
    steamPhase.value = withRepeat(
      withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
  }, []);

  const steamOpacity1 = useDerivedValue(() =>
    interpolate(steamPhase.value, [0, 0.5, 1], [0.5, 0.15, 0.5])
  );
  const steamOpacity2 = useDerivedValue(() =>
    interpolate(steamPhase.value, [0, 0.5, 1], [0.2, 0.5, 0.2])
  );

  const steam1Props = useAnimatedProps(() => ({ opacity: steamOpacity1.value }));
  const steam2Props = useAnimatedProps(() => ({ opacity: steamOpacity2.value }));

  const coffeeColor = "#5C2D0A";
  const cupColor = isOver ? colors.destructive : colors.primary;
  const eyeColor = isEmpty ? colors.mutedForeground : colors.foam;
  const mouthColor = isOver ? colors.destructive : colors.foam;

  return (
    <View style={styles.container}>
      {/* Steam puffs — shown when at or above goal */}
      <Svg
        width={CUP_W + 20}
        height={36}
        style={styles.steam}
        pointerEvents="none"
      >
        <AnimatedPath
          animatedProps={steam1Props}
          d={`M ${CUP_W * 0.28 + 10},32 C ${CUP_W * 0.18 + 10},18 ${CUP_W * 0.38 + 10},14 ${CUP_W * 0.28 + 10},2`}
          stroke={colors.mutedForeground}
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
        />
        <AnimatedPath
          animatedProps={steam2Props}
          d={`M ${CUP_W * 0.52 + 10},34 C ${CUP_W * 0.42 + 10},20 ${CUP_W * 0.62 + 10},15 ${CUP_W * 0.52 + 10},1`}
          stroke={colors.mutedForeground}
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
        />
        <AnimatedPath
          animatedProps={steam1Props}
          d={`M ${CUP_W * 0.74 + 10},30 C ${CUP_W * 0.64 + 10},16 ${CUP_W * 0.84 + 10},13 ${CUP_W * 0.74 + 10},2`}
          stroke={colors.mutedForeground}
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
        />
      </Svg>

      {/* Cup clip area (liquid inside) */}
      <View style={[styles.cupClip, { borderColor: cupColor }]}>
        <Svg
          width={CUP_W}
          height={CUP_H + 10}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          {/* Liquid body with wave */}
          <AnimatedPath
            animatedProps={liquidProps}
            fill={coffeeColor}
            opacity={0.88}
          />
          {/* Overflow splash above rim */}
          <AnimatedPath
            animatedProps={overflowProps}
            fill={coffeeColor}
            opacity={0.75}
          />
        </Svg>

        {/* Face — inside cup, above liquid */}
        <Svg
          width={CUP_W}
          height={CUP_H}
          style={[StyleSheet.absoluteFill, { top: 0 }]}
          pointerEvents="none"
        >
          {/* Left eye */}
          <AnimatedCircle
            animatedProps={eyeLProps}
            cx={CUP_W * 0.35}
            cy={CUP_H * 0.42}
            fill={eyeColor}
          />
          {/* Right eye */}
          <AnimatedCircle
            animatedProps={eyeRProps}
            cx={CUP_W * 0.65}
            cy={CUP_H * 0.42}
            fill={eyeColor}
          />
          {/* Mouth */}
          <AnimatedPath
            animatedProps={mouthProps}
            stroke={mouthColor}
            strokeWidth={2.5}
            fill="none"
            strokeLinecap="round"
          />
        </Svg>
      </View>

      {/* Handle (outside clip) */}
      <View style={[styles.handle, { borderColor: cupColor }]} />

      {/* Saucer */}
      <View style={[styles.saucer, { backgroundColor: cupColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: CUP_W + 30,
    alignItems: "center",
    position: "relative",
  },
  steam: {
    marginBottom: 2,
  },
  cupClip: {
    width: CUP_W,
    height: CUP_H,
    borderWidth: 3,
    borderRadius: 6,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    overflow: "hidden",
    position: "relative",
  },
  handle: {
    position: "absolute",
    width: 20,
    height: 28,
    borderWidth: 3,
    borderLeftWidth: 0,
    borderRadius: 14,
    right: 3,
    top: 36 + 14,
  },
  saucer: {
    width: CUP_W + 16,
    height: 6,
    borderRadius: 100,
    marginTop: 4,
    opacity: 0.7,
  },
});
