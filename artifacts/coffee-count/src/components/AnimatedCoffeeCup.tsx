import React, { useEffect } from "react";
import { View } from "react-native";
import Svg, {
  Path,
  Circle,
  Ellipse,
  Defs,
  ClipPath,
  LinearGradient as SvgGradient,
  Stop,
  G,
} from "react-native-svg";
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

// ─── Cup geometry ─────────────────────────────────────────────────────────────
// SVG canvas: 140 × 170
// Cup body: tapered ceramic shape with elegant proportions
// Handle: thin graceful C-curve
// Saucer: ellipse at base

const SVG_W = 140;
const SVG_H = 170;

// Cup interior clip — the region where liquid is rendered
// Trapezoid with gently rounded base, inset from outer edge
const CLIP_D =
  "M 27,42 L 113,42 L 104,122 Q 101,130 70,132 Q 39,130 36,122 Z";

// Cup outer silhouette — bezier-curved sides, slightly flared rim
const CUP_D =
  "M 24,36 L 116,36 " +
  "Q 119,36 119,40 " +
  "L 107,124 " +
  "Q 103,134 70,136 " +
  "Q 37,134 33,124 " +
  "L 21,40 " +
  "Q 21,36 24,36 Z";

// Rim ellipse — gives the cup a 3-D ceramic opening
// Outer: rx=46, ry=7 | Inner: rx=43, ry=5.5 (inset "depth")

// Handle — thin, elegant C-curve filled solid
const HANDLE_D =
  "M 116,56 " +
  "C 142,56 152,72 152,86 " +
  "C 152,100 142,114 116,116 " +
  "L 116,109 " +
  "C 135,107 143,96 143,86 " +
  "C 143,76 135,63 116,63 Z";

// Saucer — flat ellipse below the cup
// Rendered as ellipse: cx=70, cy=143, rx=54, ry=7

// ─── Wave constants ───────────────────────────────────────────────────────────
const WAVE_PTS = 12;
const INT_TOP_Y = 42;
const INT_BOT_Y = 132;
const INT_H = INT_BOT_Y - INT_TOP_Y; // 90

// ─── Component ────────────────────────────────────────────────────────────────
interface Props {
  current: number;
  goal: number;
}

export function AnimatedCoffeeCup({ current, goal }: Props) {
  const colors = useColors();

  const rawProgress = goal > 0 ? current / goal : 0;
  const isOver = current > goal && goal > 0;
  const isFull = current >= goal && goal > 0;

  // ── Fill animation ──────────────────────────────────────────────────────────
  const fillLevel = useSharedValue(Math.min(rawProgress, 1.25));
  useEffect(() => {
    fillLevel.value = withSpring(Math.min(rawProgress, 1.25), {
      damping: 16,
      stiffness: 75,
    });
  }, [rawProgress]);

  // ── Wave phase ──────────────────────────────────────────────────────────────
  const phase = useSharedValue(0);
  useEffect(() => {
    phase.value = withRepeat(
      withTiming(Math.PI * 2, { duration: 2600, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  // ── Liquid body + wave top ──────────────────────────────────────────────────
  const liquidProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    if (fill <= 0.01) return { d: "M 0 0" };

    const p = phase.value;
    // Wave amplitude: grows as cup fills
    const amp = fill > 0.9 ? 5.5 : fill > 0.5 ? 3.5 : 2;
    // Y of the liquid surface (measured from SVG top)
    const surfaceY = INT_TOP_Y + INT_H * (1 - Math.min(fill, 1));
    // Allow a few px overflow at top when over goal
    const clampedY = Math.max(surfaceY, INT_TOP_Y - 8);

    // Generate wavy top edge spanning full interior width
    let d = "";
    for (let i = 0; i <= WAVE_PTS; i++) {
      const t = i / WAVE_PTS;
      const x = 20 + t * 100; // wider than clip to avoid visible edge gaps
      const y = clampedY + amp * Math.sin(p + t * Math.PI * 2);
      if (i === 0) d = `M ${x.toFixed(1)},${y.toFixed(1)}`;
      else d += ` L ${x.toFixed(1)},${y.toFixed(1)}`;
    }
    // Close the path at the bottom of the SVG canvas
    d += ` L 120,${INT_BOT_Y + 6} L 20,${INT_BOT_Y + 6} Z`;
    return { d };
  });

  // ── Mouth smile ↔ frown ─────────────────────────────────────────────────────
  const mouthProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    const over = fill > 1.05;
    const cx = 70;
    const baseY = 95; // mouth center Y on the cup
    const spread = 13;
    // smile curves up, frown curves down
    const peakY = over ? baseY - 10 : baseY + 10 + fill * 5;
    return {
      d: `M ${cx - spread},${baseY} Q ${cx},${peakY.toFixed(1)} ${cx + spread},${baseY}`,
    };
  });

  // ── Eye squint when over goal ───────────────────────────────────────────────
  const eyeLProps = useAnimatedProps(() => {
    "worklet";
    return { r: fillLevel.value > 1.05 ? 2 : 3.2 };
  });
  const eyeRProps = useAnimatedProps(() => {
    "worklet";
    return { r: fillLevel.value > 1.05 ? 2 : 3.2 };
  });

  // ── Steam lines (bob up/down, visible at goal) ──────────────────────────────
  const steamBob = useSharedValue(0);
  useEffect(() => {
    steamBob.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
  }, []);

  const steam1Props = useAnimatedProps(() => ({
    opacity: interpolate(steamBob.value, [0, 0.5, 1], [0.6, 0.15, 0.6]),
  }));
  const steam2Props = useAnimatedProps(() => ({
    opacity: interpolate(steamBob.value, [0, 0.5, 1], [0.15, 0.6, 0.15]),
  }));

  // ── Colors ─────────────────────────────────────────────────────────────────
  const cupColor = isOver ? colors.destructive : colors.primary;
  const liquidColor = "#3C1A08";
  const eyeMouthColor = current === 0 ? colors.mutedForeground : colors.foam;
  const overMouthColor = colors.destructive;
  const saucerColor = colors.mocha;

  return (
    <View style={{ width: SVG_W, height: SVG_H }}>
      <Svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`}>
        <Defs>
          {/* Clip the liquid to the cup interior */}
          <ClipPath id="cupClip">
            <Path d={CLIP_D} />
          </ClipPath>

          {/* Subtle vertical gradient on the cup surface */}
          <SvgGradient id="cupGrad" x1="0" y1="0" x2="0.5" y2="1">
            <Stop offset="0" stopColor={cupColor} stopOpacity="0.85" />
            <Stop offset="0.5" stopColor={cupColor} stopOpacity="1" />
            <Stop offset="1" stopColor={cupColor} stopOpacity="0.9" />
          </SvgGradient>

          {/* Subtle sheen on left side of cup */}
          <SvgGradient id="sheenGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#ffffff" stopOpacity="0.13" />
            <Stop offset="0.35" stopColor="#ffffff" stopOpacity="0" />
          </SvgGradient>
        </Defs>

        {/* ── Saucer ─────────────────────────────────────────────────────── */}
        <Ellipse
          cx={70}
          cy={148}
          rx={54}
          ry={8}
          fill={saucerColor}
          opacity={0.55}
        />
        <Ellipse
          cx={70}
          cy={146}
          rx={48}
          ry={5.5}
          fill={saucerColor}
          opacity={0.35}
        />

        {/* ── Handle (drawn behind the cup body) ─────────────────────────── */}
        <Path d={HANDLE_D} fill="url(#cupGrad)" />

        {/* ── Cup fill (gradient base) ────────────────────────────────────── */}
        <Path d={CUP_D} fill="url(#cupGrad)" />

        {/* ── Liquid inside (clipped to cup interior) ─────────────────────── */}
        <G clipPath="url(#cupClip)">
          <AnimatedPath
            animatedProps={liquidProps}
            fill={liquidColor}
            opacity={0.92}
          />
        </G>

        {/* ── Rim (3-D elliptical opening) ────────────────────────────────── */}
        {/* Outer rim ellipse */}
        <Ellipse
          cx={70}
          cy={36}
          rx={46}
          ry={7.5}
          fill={cupColor}
          opacity={0.75}
        />
        {/* Inner rim (darker, showing cup wall depth) */}
        <Ellipse
          cx={70}
          cy={36}
          rx={43}
          ry={5.5}
          fill={liquidColor}
          opacity={current > 0 ? 0.9 : 0.3}
        />
        {/* Inner-inner rim highlight when liquid is present */}
        {current > 0 && (
          <Ellipse
            cx={70}
            cy={36}
            rx={39}
            ry={3.5}
            fill={liquidColor}
            opacity={0.85}
          />
        )}

        {/* ── Cup surface sheen ───────────────────────────────────────────── */}
        <Path d={CUP_D} fill="url(#sheenGrad)" />

        {/* ── Cup outline stroke ──────────────────────────────────────────── */}
        <Path
          d={CUP_D}
          fill="none"
          stroke={isOver ? colors.destructive : "#2C1005"}
          strokeWidth={1.5}
          opacity={0.4}
        />
        <Path
          d={HANDLE_D}
          fill="none"
          stroke={isOver ? colors.destructive : "#2C1005"}
          strokeWidth={1.5}
          opacity={0.4}
        />

        {/* ── Face ────────────────────────────────────────────────────────── */}
        {/* Left eye */}
        <AnimatedCircle
          animatedProps={eyeLProps}
          cx={56}
          cy={80}
          fill={isOver ? overMouthColor : eyeMouthColor}
          opacity={0.9}
        />
        {/* Right eye */}
        <AnimatedCircle
          animatedProps={eyeRProps}
          cx={84}
          cy={80}
          fill={isOver ? overMouthColor : eyeMouthColor}
          opacity={0.9}
        />
        {/* Mouth */}
        <AnimatedPath
          animatedProps={mouthProps}
          stroke={isOver ? overMouthColor : eyeMouthColor}
          strokeWidth={2.2}
          fill="none"
          strokeLinecap="round"
          opacity={0.9}
        />

        {/* ── Steam lines (when goal met, not over) ───────────────────────── */}
        {isFull && !isOver && (
          <G>
            <AnimatedPath
              animatedProps={steam1Props}
              d={`M 54,30 C 48,18 60,12 54,2`}
              stroke={colors.latte}
              strokeWidth={2}
              fill="none"
              strokeLinecap="round"
            />
            <AnimatedPath
              animatedProps={steam2Props}
              d={`M 70,28 C 64,16 76,10 70,0`}
              stroke={colors.latte}
              strokeWidth={2}
              fill="none"
              strokeLinecap="round"
            />
            <AnimatedPath
              animatedProps={steam1Props}
              d={`M 86,30 C 80,18 92,12 86,2`}
              stroke={colors.latte}
              strokeWidth={2}
              fill="none"
              strokeLinecap="round"
            />
          </G>
        )}
      </Svg>
    </View>
  );
}
