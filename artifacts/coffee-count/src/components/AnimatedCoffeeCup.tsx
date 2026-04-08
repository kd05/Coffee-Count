/**
 * AnimatedCoffeeCup
 *
 * Premium ceramic mug with:
 *  - White/cream body so the rising espresso fill is always clearly readable
 *  - SVG-only (no View borders) with bezier curves for elegant proportions
 *  - Handle fully within the SVG canvas (no clipping)
 *  - Anime-cute face: big eyes with sparkle dots, expressive brows, rosy cheeks
 *  - Continuous liquid wave animation
 *  - Alternating steam wisps when goal is met
 *  - Sad frown + red tint when over goal
 */

import React, { useEffect } from "react";
import { View } from "react-native";
import Svg, {
  Path,
  Circle,
  Ellipse,
  Defs,
  ClipPath,
  RadialGradient,
  LinearGradient as SvgLinearGradient,
  Stop,
  G,
} from "react-native-svg";
import Animated, {
  useSharedValue,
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

// ─── Canvas & Cup Geometry ────────────────────────────────────────────────────
const SVG_W = 170; // wide enough for handle + padding
const SVG_H = 180;

// Cup body centered at x=72 (leaving ~50px on right for handle)
const CX = 72;
const RIM_Y = 44;   // top edge of cup
const BOT_Y = 144;  // outer bottom center y

// Rim (top opening): half-width = 46 → left=26, right=118
const RL = 26;
const RR = 118;

// Bottom outer edge: half-width = 34 → left=38, right=106
const BL = 38;
const BR = 106;

// Interior clip region (inset from cup walls)
const IL = 32;     // interior left at top
const IR = 112;    // interior right at top
const IBL = 42;    // interior left at bottom
const IBR = 102;   // interior right at bottom
const IT_Y = 51;   // interior top y
const IB_Y = 140;  // interior bottom y
const I_H = IB_Y - IT_Y; // 89 – used for fill level calc

// Interior background path (cream fill so empty cup is clearly empty)
const INTERIOR_BG = `M ${IL},${IT_Y} L ${IR},${IT_Y} L ${IBR},${IB_Y} Q ${BR - 2},${IB_Y + 5} ${CX},${IB_Y + 7} Q ${BL + 2},${IB_Y + 5} ${IBL},${IB_Y} Z`;

// Cup outer silhouette (convex sides for a premium rounded ceramic feel)
const CUP_BODY =
  `M ${RL},${RIM_Y} L ${RR},${RIM_Y} ` +
  `Q ${RR + 3},${RIM_Y} ${RR + 3},${RIM_Y + 5} ` +
  `C ${RR + 3},${RIM_Y + 30} ${BR + 3},${BOT_Y - 8} ${BR + 2},${BOT_Y - 2} ` +
  `Q ${BR},${BOT_Y + 8} ${CX},${BOT_Y + 10} ` +
  `Q ${BL},${BOT_Y + 8} ${BL - 2},${BOT_Y - 2} ` +
  `C ${BL - 3},${BOT_Y - 8} ${RL - 3},${RIM_Y + 30} ${RL - 3},${RIM_Y + 5} ` +
  `Q ${RL - 3},${RIM_Y} ${RL},${RIM_Y} Z`;

// Interior clip (same shape inset)
const CUP_CLIP =
  `M ${IL},${IT_Y} L ${IR},${IT_Y} ` +
  `L ${IBR},${IB_Y} ` +
  `Q ${BR - 2},${IB_Y + 5} ${CX},${IB_Y + 7} ` +
  `Q ${BL + 2},${IB_Y + 5} ${IBL},${IB_Y} Z`;

// Handle: thin elegant C-curve — fits within SVG_W=170
// Outer arc goes to x ≈ 160, inner arc stays close to cup
const H_X0 = RR + 3;   // 121 – attachment point on cup
const HANDLE =
  `M ${H_X0},${RIM_Y + 26} ` +
  `C ${H_X0 + 44},${RIM_Y + 26} ${H_X0 + 44},${RIM_Y + 80} ${H_X0},${RIM_Y + 80} ` +
  `L ${H_X0},${RIM_Y + 72} ` +
  `C ${H_X0 + 34},${RIM_Y + 72} ${H_X0 + 34},${RIM_Y + 34} ${H_X0},${RIM_Y + 34} Z`;

// Wave constants
const WAVE_PTS = 14;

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
  const isEmpty = current === 0;

  // ── Fill level spring animation ─────────────────────────────────────────────
  const fillLevel = useSharedValue(Math.min(rawProgress, 1.2));
  useEffect(() => {
    fillLevel.value = withSpring(Math.min(rawProgress, 1.2), {
      damping: 18,
      stiffness: 80,
    });
  }, [rawProgress]);

  // ── Wave phase (continuous loop) ────────────────────────────────────────────
  const phase = useSharedValue(0);
  useEffect(() => {
    phase.value = withRepeat(
      withTiming(Math.PI * 2, { duration: 2800, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  // ── Liquid surface path (wave + body) ───────────────────────────────────────
  const liquidProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    if (fill <= 0.005) return { d: "M 0,0" };

    const p = phase.value;
    const amp = fill > 0.88 ? 5 : fill > 0.45 ? 3.5 : 2;
    // Y of liquid surface: IT_Y when full, IB_Y when empty
    const surfaceY = IT_Y + I_H * (1 - Math.min(fill, 1.0));
    const clampedY = Math.max(surfaceY, IT_Y - 6); // allow slight overflow

    let d = "";
    for (let i = 0; i <= WAVE_PTS; i++) {
      const t = i / WAVE_PTS;
      const x = 18 + t * 108; // slightly wider than clip to avoid gaps
      const y = clampedY + amp * Math.sin(p + t * Math.PI * 2);
      if (i === 0) d = `M ${x.toFixed(1)},${y.toFixed(1)}`;
      else d += ` L ${x.toFixed(1)},${y.toFixed(1)}`;
    }
    d += ` L 126,${IB_Y + 8} L 18,${IB_Y + 8} Z`;
    return { d };
  });

  // ── Face: mouth (smile ↔ frown) ─────────────────────────────────────────────
  const mouthProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    const over = fill > 1.05;
    const spread = 14;
    const baseY = 104;
    const ctrl = over ? baseY - 11 : baseY + 9 + fill * 6;
    return {
      d: `M ${CX - spread},${baseY} Q ${CX},${ctrl.toFixed(1)} ${CX + spread},${baseY}`,
    };
  });

  // ── Eye size (squint when over goal) ────────────────────────────────────────
  const eyeLProps = useAnimatedProps(() => {
    "worklet";
    return { ry: fillLevel.value > 1.05 ? 2.5 : 5 };
  });
  const eyeRProps = useAnimatedProps(() => {
    "worklet";
    return { ry: fillLevel.value > 1.05 ? 2.5 : 5 };
  });

  // ── Cheek blush opacity (appears when smiling / filling up) ─────────────────
  const cheekProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    const over = fill > 1.05;
    return {
      opacity: over ? 0 : fill > 0.15 ? interpolate(fill, [0.15, 0.6], [0, 0.45]) : 0,
    };
  });

  // ── Steam (alternating opacity when full) ───────────────────────────────────
  const steamBob = useSharedValue(0);
  useEffect(() => {
    steamBob.value = withRepeat(
      withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
  }, []);

  const steam1Props = useAnimatedProps(() => ({
    opacity: interpolate(steamBob.value, [0, 0.5, 1], [0.65, 0.1, 0.65]),
  }));
  const steam2Props = useAnimatedProps(() => ({
    opacity: interpolate(steamBob.value, [0, 0.5, 1], [0.1, 0.65, 0.1]),
  }));

  // ── Color palette ───────────────────────────────────────────────────────────
  // Cup body is always cream/white so the dark liquid fill is clearly readable
  const cupBodyColor = "#FBF2E8";   // warm off-white ceramic
  const cupStrokeColor = isOver ? colors.destructive : "#8B6040"; // warm brown edge
  const liquidColor = "#2E1006";    // very dark espresso
  const interiorBgColor = "#F5E8D5"; // slightly warmer cream for interior
  const eyeColor = isOver ? "#C0392B" : "#4A2010"; // brown eyes, red when sad
  const mouthColor = isOver ? "#C0392B" : "#4A2010";
  const cheekColor = "#E8836A";
  const rimTopColor = isOver ? colors.destructive : "#C4956A"; // caramel rim highlight
  const saucerColor = isOver ? "#E57373" : "#C4956A";
  const steamColor = colors.latte;
  const handleColor = "#F0E4D0"; // slightly darker cream for handle

  return (
    <View style={{ width: SVG_W, height: SVG_H }}>
      <Svg
        width={SVG_W}
        height={SVG_H}
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      >
        <Defs>
          {/* Clip to cup interior */}
          <ClipPath id="cupInteriorClip">
            <Path d={CUP_CLIP} />
          </ClipPath>

          {/* Cup body gradient (top = brighter, left = sheen) */}
          <SvgLinearGradient id="cupBodyGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
            <Stop offset="0.4" stopColor={cupBodyColor} stopOpacity="1" />
            <Stop offset="1" stopColor="#EDD9BC" stopOpacity="1" />
          </SvgLinearGradient>

          {/* Left-side gloss sheen */}
          <SvgLinearGradient id="cupSheenGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.22" />
            <Stop offset="0.28" stopColor="#FFFFFF" stopOpacity="0" />
          </SvgLinearGradient>

          {/* Liquid surface shimmer */}
          <SvgLinearGradient id="liquidShimmer" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#6B3010" stopOpacity="0.7" />
            <Stop offset="0.15" stopColor={liquidColor} stopOpacity="1" />
            <Stop offset="1" stopColor={liquidColor} stopOpacity="1" />
          </SvgLinearGradient>

          {/* Handle gradient */}
          <SvgLinearGradient id="handleGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={cupBodyColor} stopOpacity="1" />
            <Stop offset="0.5" stopColor="#FAECD8" stopOpacity="1" />
            <Stop offset="1" stopColor="#E8D3B0" stopOpacity="1" />
          </SvgLinearGradient>
        </Defs>

        {/* ── Saucer ──────────────────────────────────────────────────────── */}
        <Ellipse cx={CX} cy={BOT_Y + 22} rx={60} ry={9} fill={saucerColor} opacity={0.28} />
        <Ellipse cx={CX} cy={BOT_Y + 19} rx={52} ry={6} fill={saucerColor} opacity={0.45} />

        {/* ── Handle (drawn first, behind cup body) ───────────────────────── */}
        <Path d={HANDLE} fill="url(#handleGrad)" />
        <Path
          d={HANDLE}
          fill="none"
          stroke={cupStrokeColor}
          strokeWidth={1.2}
          opacity={0.35}
        />

        {/* ── Cup body (white ceramic gradient) ──────────────────────────── */}
        <Path d={CUP_BODY} fill="url(#cupBodyGrad)" />

        {/* ── Interior: cream background (makes empty state obvious) ──────── */}
        <G clipPath="url(#cupInteriorClip)">
          {/* Cream interior base — always rendered */}
          <Path d={INTERIOR_BG} fill={interiorBgColor} />

          {/* Rising coffee liquid on top */}
          <AnimatedPath
            animatedProps={liquidProps}
            fill="url(#liquidShimmer)"
            opacity={0.95}
          />
        </G>

        {/* ── Cup left-side gloss sheen (drawn over everything) ───────────── */}
        <Path d={CUP_BODY} fill="url(#cupSheenGrad)" />

        {/* ── Cup outline stroke ──────────────────────────────────────────── */}
        <Path
          d={CUP_BODY}
          fill="none"
          stroke={cupStrokeColor}
          strokeWidth={1.8}
          opacity={0.5}
        />

        {/* ── Rim: ellipse showing 3-D cup opening ────────────────────────── */}
        {/* Outer rim shadow */}
        <Ellipse cx={CX} cy={RIM_Y} rx={47} ry={8} fill={rimTopColor} opacity={0.3} />
        {/* Rim highlight (creamy top lip) */}
        <Ellipse cx={CX} cy={RIM_Y} rx={44} ry={6} fill="#FFFFFF" opacity={0.55} />
        {/* Inner rim depth (shows the cup is hollow) */}
        <Ellipse
          cx={CX}
          cy={RIM_Y}
          rx={40}
          ry={4.5}
          fill={isEmpty ? interiorBgColor : liquidColor}
          opacity={0.75}
        />
        {/* Inner rim subtle highlight */}
        <Ellipse cx={CX} cy={RIM_Y - 1} rx={36} ry={2.5} fill="#FFFFFF" opacity={isEmpty ? 0.5 : 0.08} />

        {/* ── Face ──────────────────────────────────────────────────────────── */}

        {/* Eyebrows (two short arcs above eyes) */}
        {!isOver && (
          <>
            <Path
              d={`M ${CX - 22},${76} Q ${CX - 14},${72} ${CX - 6},${76}`}
              stroke={eyeColor}
              strokeWidth={1.8}
              fill="none"
              strokeLinecap="round"
              opacity={0.6}
            />
            <Path
              d={`M ${CX + 6},${76} Q ${CX + 14},${72} ${CX + 22},${76}`}
              stroke={eyeColor}
              strokeWidth={1.8}
              fill="none"
              strokeLinecap="round"
              opacity={0.6}
            />
          </>
        )}
        {/* Worried brows when over goal */}
        {isOver && (
          <>
            <Path
              d={`M ${CX - 22},${73} Q ${CX - 14},${77} ${CX - 6},${74}`}
              stroke={eyeColor}
              strokeWidth={1.8}
              fill="none"
              strokeLinecap="round"
              opacity={0.7}
            />
            <Path
              d={`M ${CX + 6},${74} Q ${CX + 14},${77} ${CX + 22},${73}`}
              stroke={eyeColor}
              strokeWidth={1.8}
              fill="none"
              strokeLinecap="round"
              opacity={0.7}
            />
          </>
        )}

        {/* Left eye (oval) */}
        <AnimatedEllipse
          animatedProps={eyeLProps}
          cx={CX - 14}
          cy={84}
          rx={5}
          fill={eyeColor}
        />
        {/* Left eye sparkle */}
        <Circle cx={CX - 11} cy={81} r={1.6} fill="#FFFFFF" opacity={0.9} />

        {/* Right eye (oval) */}
        <AnimatedEllipse
          animatedProps={eyeRProps}
          cx={CX + 14}
          cy={84}
          rx={5}
          fill={eyeColor}
        />
        {/* Right eye sparkle */}
        <Circle cx={CX + 17} cy={81} r={1.6} fill="#FFFFFF" opacity={0.9} />

        {/* Rosy cheeks (only when filling up) */}
        <AnimatedEllipse
          animatedProps={cheekProps}
          cx={CX - 24}
          cy={93}
          rx={9}
          ry={5}
          fill={cheekColor}
        />
        <AnimatedEllipse
          animatedProps={cheekProps}
          cx={CX + 24}
          cy={93}
          rx={9}
          ry={5}
          fill={cheekColor}
        />

        {/* Mouth */}
        <AnimatedPath
          animatedProps={mouthProps}
          stroke={mouthColor}
          strokeWidth={2.4}
          fill="none"
          strokeLinecap="round"
          opacity={0.85}
        />

        {/* ── Steam (when goal met, not over) ─────────────────────────────── */}
        {isFull && !isOver && (
          <G>
            {/* Left wisp */}
            <AnimatedPath
              animatedProps={steam1Props}
              d={`M ${CX - 20},${RIM_Y - 3} C ${CX - 26},${RIM_Y - 14} ${CX - 14},${RIM_Y - 22} ${CX - 20},${RIM_Y - 33}`}
              stroke={steamColor}
              strokeWidth={2.2}
              fill="none"
              strokeLinecap="round"
            />
            {/* Center wisp */}
            <AnimatedPath
              animatedProps={steam2Props}
              d={`M ${CX},${RIM_Y - 5} C ${CX - 6},${RIM_Y - 17} ${CX + 6},${RIM_Y - 25} ${CX},${RIM_Y - 36}`}
              stroke={steamColor}
              strokeWidth={2.2}
              fill="none"
              strokeLinecap="round"
            />
            {/* Right wisp */}
            <AnimatedPath
              animatedProps={steam1Props}
              d={`M ${CX + 20},${RIM_Y - 3} C ${CX + 26},${RIM_Y - 14} ${CX + 14},${RIM_Y - 22} ${CX + 20},${RIM_Y - 33}`}
              stroke={steamColor}
              strokeWidth={2.2}
              fill="none"
              strokeLinecap="round"
            />
          </G>
        )}
      </Svg>
    </View>
  );
}
