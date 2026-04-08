/**
 * AnimatedCoffeeCup — premium ceramic mug with:
 *  - White ceramic body (empty state is visually obvious)
 *  - Rising espresso fill with sine-wave surface
 *  - Face drawn OUTSIDE the clip so it's always legible (white-halo outlines)
 *  - withTiming + ease-out fill animation — zero overshoot, no transient sad face
 *  - Drips down the outside + saucer puddle when over goal
 *  - Steam wisps when goal is met
 */

import React, { useEffect } from "react";
import { View } from "react-native";
import Svg, {
  Path,
  Circle,
  Ellipse,
  Defs,
  ClipPath,
  LinearGradient as SvgLinearGradient,
  Stop,
  G,
} from "react-native-svg";
import Animated, {
  useSharedValue,
  useDerivedValue,
  useAnimatedProps,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  interpolate,
} from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";

const AnimatedPath   = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

// ─── Canvas & Cup Geometry ───────────────────────────────────────────────────
const SVG_W = 170;
const SVG_H = 185;

const CX    = 72;   // cup horizontal center
const RIM_Y = 44;   // y of the top rim
const BOT_Y = 148;  // y of the outer bottom of the cup body

// Rim half-widths
const RL = 24;      // left rim x
const RR = 120;     // right rim x

// Bottom outer half-widths (cup tapers inward)
const BL = 36;      // left bottom x
const BR = 108;     // right bottom x

// Interior clip region
const IL = 30;  const IR = 114;  // interior left/right at top
const IBL = 40; const IBR = 104; // interior left/right at bottom
const IT_Y = 52;                 // interior top y
const IB_Y = 142;                // interior bottom y
const I_H  = IB_Y - IT_Y;       // 90 — full liquid height

// Handle attachment on right side of rim
const H_X = RR + 2;   // 122

// ─── Static SVG path strings ─────────────────────────────────────────────────

// Cup outer silhouette — convex ceramic sides
const CUP_BODY =
  `M ${RL},${RIM_Y} L ${RR},${RIM_Y} ` +
  `Q ${RR + 3},${RIM_Y} ${RR + 3},${RIM_Y + 5} ` +
  `C ${RR + 3},${RIM_Y + 28} ${BR + 3},${BOT_Y - 10} ${BR + 2},${BOT_Y - 3} ` +
  `Q ${BR},${BOT_Y + 9} ${CX},${BOT_Y + 11} ` +
  `Q ${BL},${BOT_Y + 9} ${BL - 2},${BOT_Y - 3} ` +
  `C ${BL - 3},${BOT_Y - 10} ${RL - 3},${RIM_Y + 28} ${RL - 3},${RIM_Y + 5} ` +
  `Q ${RL - 3},${RIM_Y} ${RL},${RIM_Y} Z`;

// Interior clip — slightly inset from cup body
const CUP_CLIP =
  `M ${IL},${IT_Y} L ${IR},${IT_Y} ` +
  `L ${IBR},${IB_Y} ` +
  `Q ${BR - 2},${IB_Y + 5} ${CX},${IB_Y + 7} ` +
  `Q ${BL + 2},${IB_Y + 5} ${IBL},${IB_Y} Z`;

// Interior background path (always cream — makes empty state obvious)
const INTERIOR_BG =
  `M ${IL},${IT_Y} L ${IR},${IT_Y} ` +
  `L ${IBR},${IB_Y} ` +
  `Q ${BR - 2},${IB_Y + 5} ${CX},${IB_Y + 7} ` +
  `Q ${BL + 2},${IB_Y + 5} ${IBL},${IB_Y} Z`;

// Handle — thin elegant C-curve, max x ≈ 163 (fits within SVG_W=170)
const HANDLE =
  `M ${H_X},${RIM_Y + 28} ` +
  `C ${H_X + 43},${RIM_Y + 28} ${H_X + 43},${RIM_Y + 82} ${H_X},${RIM_Y + 82} ` +
  `L ${H_X},${RIM_Y + 73} ` +
  `C ${H_X + 33},${RIM_Y + 73} ${H_X + 33},${RIM_Y + 37} ${H_X},${RIM_Y + 37} Z`;

// Wave geometry
const WAVE_PTS = 14;

// Face positions (upper portion of cup so eyes stay above half-fill)
const EYE_L_CX = CX - 16;
const EYE_R_CX = CX + 16;
const EYE_CY   = 84;
const MOUTH_Y   = 104;

// Drip positions (outside the cup walls)
const DRIP_L_CX = RL - 6;   // left outer wall x
const DRIP_R_CX = RR + 6;   // right outer wall x
const DRIP_START_Y = RIM_Y + 10;
const DRIP_END_Y   = BOT_Y + 18;

// ─── Component ───────────────────────────────────────────────────────────────
interface Props {
  current: number;
  goal: number;
}

export function AnimatedCoffeeCup({ current, goal }: Props) {
  const colors = useColors();

  const rawProgress = goal > 0 ? current / goal : 0;
  const isOver  = current > goal && goal > 0;
  const isFull  = current >= goal && goal > 0;
  const isEmpty = current === 0;

  // ── Fill: withTiming + ease-out → NO overshoot → no transient sad face ──────
  const fillLevel = useSharedValue(0);
  useEffect(() => {
    fillLevel.value = withTiming(Math.min(rawProgress, 1.25), {
      duration: 650,
      easing: Easing.out(Easing.cubic),
    });
  }, [rawProgress]);

  // ── Wave phase ───────────────────────────────────────────────────────────────
  const phase = useSharedValue(0);
  useEffect(() => {
    phase.value = withRepeat(
      withTiming(Math.PI * 2, { duration: 2800, easing: Easing.linear }),
      -1, false
    );
  }, []);

  // ── Liquid wave path ─────────────────────────────────────────────────────────
  const liquidProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    if (fill <= 0.005) return { d: "M 0 0" };
    const p   = phase.value;
    const amp = fill > 0.88 ? 5.5 : fill > 0.45 ? 3.5 : 2;
    const surfY = IT_Y + I_H * (1 - Math.min(fill, 1.0));
    const clampY = Math.max(surfY, IT_Y - 7);
    let d = "";
    for (let i = 0; i <= WAVE_PTS; i++) {
      const t = i / WAVE_PTS;
      const x = 16 + t * 112;
      const y = clampY + amp * Math.sin(p + t * Math.PI * 2);
      d += i === 0 ? `M ${x.toFixed(1)},${y.toFixed(1)}` : ` L ${x.toFixed(1)},${y.toFixed(1)}`;
    }
    d += ` L 128,${IB_Y + 8} L 16,${IB_Y + 8} Z`;
    return { d };
  });

  // ── Mouth path (shared derived string so we can reuse for halo + stroke) ─────
  const mouthD = useDerivedValue(() => {
    "worklet";
    const fill = fillLevel.value;
    const over = fill > 1.04;
    const spread = 14;
    const ctrl = over
      ? MOUTH_Y - 11
      : MOUTH_Y + 8 + fill * 7;
    return `M ${CX - spread},${MOUTH_Y} Q ${CX},${ctrl.toFixed(1)} ${CX + spread},${MOUTH_Y}`;
  });

  const mouthHaloProps = useAnimatedProps(() => ({ d: mouthD.value }));
  const mouthLineProps = useAnimatedProps(() => ({ d: mouthD.value }));

  // ── Eye radius (squint when over) ────────────────────────────────────────────
  const eyeRy = useDerivedValue(() =>
    fillLevel.value > 1.04 ? 2.5 : 5
  );
  const eyeLProps = useAnimatedProps(() => ({ ry: eyeRy.value }));
  const eyeRProps = useAnimatedProps(() => ({ ry: eyeRy.value }));

  // ── Rosy cheeks (fade in as cup fills, disappear when over) ──────────────────
  const cheekOpacity = useDerivedValue(() => {
    const f = fillLevel.value;
    if (f > 1.04 || f < 0.15) return 0;
    return interpolate(f, [0.15, 0.6], [0, 0.45]);
  });
  const cheekProps = useAnimatedProps(() => ({ opacity: cheekOpacity.value }));

  // ── Drip 1 (left wall, when isOver) ──────────────────────────────────────────
  const drip1Cy = useSharedValue(DRIP_START_Y);
  const drip2Cy = useSharedValue(DRIP_START_Y);
  useEffect(() => {
    if (isOver) {
      drip1Cy.value = withRepeat(
        withSequence(
          withTiming(DRIP_END_Y, { duration: 1400, easing: Easing.in(Easing.quad) }),
          withTiming(DRIP_START_Y, { duration: 0 })
        ),
        -1, false
      );
      drip2Cy.value = withDelay(
        720,
        withRepeat(
          withSequence(
            withTiming(DRIP_END_Y, { duration: 1700, easing: Easing.in(Easing.quad) }),
            withTiming(DRIP_START_Y, { duration: 0 })
          ),
          -1, false
        )
      );
    } else {
      drip1Cy.value = DRIP_START_Y;
      drip2Cy.value = DRIP_START_Y;
    }
  }, [isOver]);

  const drip1Props = useAnimatedProps(() => {
    "worklet";
    const cy = drip1Cy.value;
    const t  = (cy - DRIP_START_Y) / (DRIP_END_Y - DRIP_START_Y);
    return {
      cy,
      r:       3 + t * 2.5,
      opacity: t < 0.06 ? t / 0.06 : t > 0.88 ? (1 - t) / 0.12 : 1,
    };
  });

  const drip2Props = useAnimatedProps(() => {
    "worklet";
    const cy = drip2Cy.value;
    const t  = (cy - DRIP_START_Y) / (DRIP_END_Y - DRIP_START_Y);
    return {
      cy,
      r:       2.5 + t * 2,
      opacity: t < 0.06 ? t / 0.06 : t > 0.88 ? (1 - t) / 0.12 : 1,
    };
  });

  // Saucer puddle — pulsing when over goal
  const puddleR = useSharedValue(0);
  useEffect(() => {
    if (isOver) {
      puddleR.value = withRepeat(
        withSequence(
          withTiming(14, { duration: 900, easing: Easing.out(Easing.quad) }),
          withTiming(10, { duration: 700, easing: Easing.inOut(Easing.sin) })
        ),
        -1, true
      );
    } else {
      puddleR.value = 0;
    }
  }, [isOver]);
  const puddleProps = useAnimatedProps(() => ({
    rx: puddleR.value,
    ry: puddleR.value * 0.38,
    opacity: puddleR.value > 0 ? 0.55 : 0,
  }));

  // ── Steam (alternating, goal met) ────────────────────────────────────────────
  const steamBob = useSharedValue(0);
  useEffect(() => {
    steamBob.value = withRepeat(
      withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
      -1, true
    );
  }, []);
  const steam1Props = useAnimatedProps(() => ({
    opacity: interpolate(steamBob.value, [0, 0.5, 1], [0.65, 0.1, 0.65]),
  }));
  const steam2Props = useAnimatedProps(() => ({
    opacity: interpolate(steamBob.value, [0, 0.5, 1], [0.1, 0.65, 0.1]),
  }));

  // ── Colors ───────────────────────────────────────────────────────────────────
  const accent        = isOver ? colors.destructive : colors.primary;
  const liquidColor   = "#2A0F04";
  const cupBodyLight  = "#FEFAF5";
  const interiorBg    = "#F4E8D3";
  const strokeColor   = isOver ? colors.destructive : "#7A5030";
  const saucerColor   = isOver ? "#E57373" : "#C4906A";
  const steamColor    = colors.latte;
  const eyeColor      = isOver ? colors.destructive : "#2C1005";
  const mouthColor    = isOver ? colors.destructive : "#2C1005";

  return (
    <View style={{ width: SVG_W, height: SVG_H }}>
      <Svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`}>
        <Defs>
          <ClipPath id="cupClip">
            <Path d={CUP_CLIP} />
          </ClipPath>

          {/* Cup body gradient: bright at top → warm cream at base */}
          <SvgLinearGradient id="cupGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"    stopColor="#FFFFFF"    stopOpacity="1"   />
            <Stop offset="0.35" stopColor={cupBodyLight} stopOpacity="1" />
            <Stop offset="1"    stopColor="#EDD9BC"    stopOpacity="1"   />
          </SvgLinearGradient>

          {/* Left-edge gloss */}
          <SvgLinearGradient id="sheenGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0"    stopColor="#FFFFFF" stopOpacity="0.24" />
            <Stop offset="0.25" stopColor="#FFFFFF" stopOpacity="0"   />
          </SvgLinearGradient>

          {/* Handle gradient */}
          <SvgLinearGradient id="handleGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0"   stopColor={cupBodyLight} stopOpacity="1" />
            <Stop offset="0.6" stopColor="#EDD9BC"      stopOpacity="1" />
            <Stop offset="1"   stopColor="#DCC8A0"      stopOpacity="1" />
          </SvgLinearGradient>

          {/* Liquid shimmer */}
          <SvgLinearGradient id="liquidGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"    stopColor="#5C2006" stopOpacity="0.7" />
            <Stop offset="0.12" stopColor={liquidColor} stopOpacity="1" />
            <Stop offset="1"    stopColor={liquidColor} stopOpacity="1" />
          </SvgLinearGradient>
        </Defs>

        {/* ── Saucer ──────────────────────────────────────────────────────── */}
        <Ellipse cx={CX} cy={BOT_Y + 24} rx={62} ry={10} fill={saucerColor} opacity={0.22} />
        <Ellipse cx={CX} cy={BOT_Y + 21} rx={55} ry={7}  fill={saucerColor} opacity={0.40} />
        <Ellipse cx={CX} cy={BOT_Y + 19} rx={46} ry={4}  fill={saucerColor} opacity={0.55} />

        {/* Saucer puddle (appears + pulses when over goal) */}
        <AnimatedEllipse
          animatedProps={puddleProps}
          cx={DRIP_L_CX + 6}
          cy={BOT_Y + 20}
          fill={liquidColor}
        />

        {/* ── Drips down left outer wall (when over goal) ──────────────── */}
        <AnimatedCircle
          animatedProps={drip1Props}
          cx={DRIP_L_CX}
          fill={liquidColor}
        />
        <AnimatedCircle
          animatedProps={drip2Props}
          cx={DRIP_R_CX}
          fill={liquidColor}
        />

        {/* ── Handle (behind cup body) ─────────────────────────────────── */}
        <Path d={HANDLE} fill="url(#handleGrad)" />
        <Path d={HANDLE} fill="none" stroke={strokeColor} strokeWidth={1.2} opacity={0.35} />

        {/* ── Cup body ─────────────────────────────────────────────────── */}
        <Path d={CUP_BODY} fill="url(#cupGrad)" />

        {/* ── Interior: cream base + rising liquid (both clipped) ───────── */}
        <G clipPath="url(#cupClip)">
          {/* Always-cream background = empty cup is clearly cream, not dark */}
          <Path d={INTERIOR_BG} fill={interiorBg} />
          {/* Espresso rising from bottom */}
          <AnimatedPath animatedProps={liquidProps} fill="url(#liquidGrad)" opacity={0.96} />
        </G>

        {/* ── Left gloss sheen (over everything inside) ────────────────── */}
        <Path d={CUP_BODY} fill="url(#sheenGrad)" />

        {/* ── Cup outline ──────────────────────────────────────────────── */}
        <Path d={CUP_BODY} fill="none" stroke={strokeColor} strokeWidth={1.8} opacity={0.45} />

        {/* ── Rim: 3-D layered ellipses showing cup opening depth ──────── */}
        <Ellipse cx={CX} cy={RIM_Y} rx={48} ry={8.5} fill={accent}       opacity={0.28} />
        <Ellipse cx={CX} cy={RIM_Y} rx={45} ry={6.5} fill="#FFFFFF"      opacity={0.55} />
        <Ellipse cx={CX} cy={RIM_Y} rx={41} ry={4.5} fill={isEmpty ? interiorBg : liquidColor} opacity={0.8} />
        <Ellipse cx={CX} cy={RIM_Y - 1} rx={37} ry={2.5} fill="#FFFFFF"  opacity={isEmpty ? 0.55 : 0.08} />

        {/* ── Eyebrows ─────────────────────────────────────────────────── */}
        {/* White halo behind brows for contrast on dark liquid */}
        <Path
          d={isOver
            ? `M ${EYE_L_CX - 8},${EYE_CY - 12} Q ${EYE_L_CX},${EYE_CY - 7} ${EYE_L_CX + 8},${EYE_CY - 11}`
            : `M ${EYE_L_CX - 8},${EYE_CY - 11} Q ${EYE_L_CX},${EYE_CY - 16} ${EYE_L_CX + 8},${EYE_CY - 11}`}
          stroke="#FFFFFF" strokeWidth={4.5} fill="none" strokeLinecap="round" opacity={0.7}
        />
        <Path
          d={isOver
            ? `M ${EYE_R_CX - 8},${EYE_CY - 11} Q ${EYE_R_CX},${EYE_CY - 7} ${EYE_R_CX + 8},${EYE_CY - 12}`
            : `M ${EYE_R_CX - 8},${EYE_CY - 11} Q ${EYE_R_CX},${EYE_CY - 16} ${EYE_R_CX + 8},${EYE_CY - 11}`}
          stroke="#FFFFFF" strokeWidth={4.5} fill="none" strokeLinecap="round" opacity={0.7}
        />
        {/* Actual brows */}
        <Path
          d={isOver
            ? `M ${EYE_L_CX - 8},${EYE_CY - 12} Q ${EYE_L_CX},${EYE_CY - 7} ${EYE_L_CX + 8},${EYE_CY - 11}`
            : `M ${EYE_L_CX - 8},${EYE_CY - 11} Q ${EYE_L_CX},${EYE_CY - 16} ${EYE_L_CX + 8},${EYE_CY - 11}`}
          stroke={eyeColor} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.75}
        />
        <Path
          d={isOver
            ? `M ${EYE_R_CX - 8},${EYE_CY - 11} Q ${EYE_R_CX},${EYE_CY - 7} ${EYE_R_CX + 8},${EYE_CY - 12}`
            : `M ${EYE_R_CX - 8},${EYE_CY - 11} Q ${EYE_R_CX},${EYE_CY - 16} ${EYE_R_CX + 8},${EYE_CY - 11}`}
          stroke={eyeColor} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.75}
        />

        {/* ── Eyes — white ring halo → dark pupil → sparkle ──────────── */}
        {/* Left eye halo */}
        <Circle cx={EYE_L_CX} cy={EYE_CY} r={8.5} fill="#FFFFFF" opacity={0.92} />
        {/* Left eye */}
        <AnimatedEllipse animatedProps={eyeLProps} cx={EYE_L_CX} cy={EYE_CY} rx={5} fill={eyeColor} />
        {/* Left sparkle */}
        <Circle cx={EYE_L_CX + 3} cy={EYE_CY - 3} r={2} fill="#FFFFFF" opacity={0.95} />

        {/* Right eye halo */}
        <Circle cx={EYE_R_CX} cy={EYE_CY} r={8.5} fill="#FFFFFF" opacity={0.92} />
        {/* Right eye */}
        <AnimatedEllipse animatedProps={eyeRProps} cx={EYE_R_CX} cy={EYE_CY} rx={5} fill={eyeColor} />
        {/* Right sparkle */}
        <Circle cx={EYE_R_CX + 3} cy={EYE_CY - 3} r={2} fill="#FFFFFF" opacity={0.95} />

        {/* ── Rosy cheeks ──────────────────────────────────────────────── */}
        <AnimatedEllipse animatedProps={cheekProps} cx={EYE_L_CX - 12} cy={EYE_CY + 9} rx={9} ry={5} fill="#E8836A" />
        <AnimatedEllipse animatedProps={cheekProps} cx={EYE_R_CX + 12} cy={EYE_CY + 9} rx={9} ry={5} fill="#E8836A" />

        {/* ── Mouth — white halo then colored stroke ───────────────────── */}
        <AnimatedPath
          animatedProps={mouthHaloProps}
          stroke="#FFFFFF"
          strokeWidth={5.5}
          fill="none"
          strokeLinecap="round"
          opacity={0.82}
        />
        <AnimatedPath
          animatedProps={mouthLineProps}
          stroke={mouthColor}
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
          opacity={0.88}
        />

        {/* ── Steam wisps (when goal met, not over) ────────────────────── */}
        {isFull && !isOver && (
          <G>
            <AnimatedPath
              animatedProps={steam1Props}
              d={`M ${CX - 22},${RIM_Y - 2} C ${CX - 28},${RIM_Y - 14} ${CX - 15},${RIM_Y - 24} ${CX - 22},${RIM_Y - 36}`}
              stroke={steamColor} strokeWidth={2.3} fill="none" strokeLinecap="round"
            />
            <AnimatedPath
              animatedProps={steam2Props}
              d={`M ${CX},${RIM_Y - 5} C ${CX - 7},${RIM_Y - 18} ${CX + 7},${RIM_Y - 28} ${CX},${RIM_Y - 40}`}
              stroke={steamColor} strokeWidth={2.3} fill="none" strokeLinecap="round"
            />
            <AnimatedPath
              animatedProps={steam1Props}
              d={`M ${CX + 22},${RIM_Y - 2} C ${CX + 28},${RIM_Y - 14} ${CX + 15},${RIM_Y - 24} ${CX + 22},${RIM_Y - 36}`}
              stroke={steamColor} strokeWidth={2.3} fill="none" strokeLinecap="round"
            />
          </G>
        )}
      </Svg>
    </View>
  );
}
