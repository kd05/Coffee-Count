/**
 * AnimatedCoffeeCup — v3
 *  - Teardrop-shaped drips (not circles)
 *  - Cute anime sad face with tears + angry smoke when over goal
 *  - Premium D-ring handle with highlights
 *  - Layered ceramic saucer with perspective depth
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

const AnimatedPath    = Animated.createAnimatedComponent(Path);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

// ─── Canvas & Cup Geometry ───────────────────────────────────────────────────
const SVG_W = 174;
const SVG_H = 192;

const CX    = 74;   // cup horizontal center
const RIM_Y = 44;   // top rim y
const BOT_Y = 148;  // outer cup bottom y

const RL = 24; const RR = 124; // rim left/right x
const BL = 36; const BR = 112; // bottom outer left/right x

// Interior clip
const IL = 30; const IR = 118;   // interior top left/right x
const IBL = 40; const IBR = 108; // interior bottom left/right x
const IT_Y = 52; const IB_Y = 143;
const I_H  = IB_Y - IT_Y; // 91

// Face anchor points
const EYE_L = CX - 17;
const EYE_R = CX + 17;
const EYE_Y = 83;
const MOUTH_Y = 103;

// Drip x positions (outside cup walls)
const DRIP_L = RL - 7;
const DRIP_R = RR + 7;
const DRIP_START = RIM_Y + 8;
const DRIP_END   = BOT_Y + 22;

// ─── Static paths ────────────────────────────────────────────────────────────

const CUP_BODY =
  `M ${RL},${RIM_Y} L ${RR},${RIM_Y} ` +
  `Q ${RR + 3},${RIM_Y} ${RR + 3},${RIM_Y + 5} ` +
  `C ${RR + 3},${RIM_Y + 28} ${BR + 3},${BOT_Y - 10} ${BR + 2},${BOT_Y - 3} ` +
  `Q ${BR},${BOT_Y + 9} ${CX},${BOT_Y + 11} ` +
  `Q ${BL},${BOT_Y + 9} ${BL - 2},${BOT_Y - 3} ` +
  `C ${BL - 3},${BOT_Y - 10} ${RL - 3},${RIM_Y + 28} ${RL - 3},${RIM_Y + 5} ` +
  `Q ${RL - 3},${RIM_Y} ${RL},${RIM_Y} Z`;

const CUP_CLIP =
  `M ${IL},${IT_Y} L ${IR},${IT_Y} ` +
  `L ${IBR},${IB_Y} ` +
  `Q ${BR - 2},${IB_Y + 5} ${CX},${IB_Y + 7} ` +
  `Q ${BL + 2},${IB_Y + 5} ${IBL},${IB_Y} Z`;

// Premium D-ring handle:
// Outer arch — generous loop; inner — creates the ring channel
// Max x ≈ 169 (fits SVG_W=174)
const HX = RR + 2; // 126 — cup wall attachment x
const HANDLE_OUTER =
  `M ${HX},${RIM_Y + 26} ` +
  `C ${HX},${RIM_Y + 18} ${HX + 10},${RIM_Y + 14} ${HX + 22},${RIM_Y + 16} ` +   // thumb rest arch top
  `C ${HX + 46},${RIM_Y + 18} ${HX + 46},${RIM_Y + 86} ${HX + 22},${RIM_Y + 88} ` + // outer arc
  `C ${HX + 10},${RIM_Y + 90} ${HX},${RIM_Y + 86} ${HX},${RIM_Y + 78} ` +          // bottom attach
  `L ${HX},${RIM_Y + 70} ` +
  `C ${HX},${RIM_Y + 76} ${HX + 8},${RIM_Y + 80} ${HX + 20},${RIM_Y + 78} ` +
  `C ${HX + 36},${RIM_Y + 76} ${HX + 36},${RIM_Y + 28} ${HX + 20},${RIM_Y + 26} ` +
  `C ${HX + 8},${RIM_Y + 24} ${HX},${RIM_Y + 30} ${HX},${RIM_Y + 26} Z`;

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

  // ── Fill (no overshoot) ──────────────────────────────────────────────────
  const fillLevel = useSharedValue(0);
  useEffect(() => {
    fillLevel.value = withTiming(Math.min(rawProgress, 1.25), {
      duration: 700,
      easing: Easing.out(Easing.cubic),
    });
  }, [rawProgress]);

  // ── Wave phase ───────────────────────────────────────────────────────────
  const phase = useSharedValue(0);
  useEffect(() => {
    phase.value = withRepeat(
      withTiming(Math.PI * 2, { duration: 2800, easing: Easing.linear }),
      -1, false
    );
  }, []);

  // ── Liquid path ──────────────────────────────────────────────────────────
  const liquidProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    if (fill <= 0.005) return { d: "M 0 0" };
    const p   = phase.value;
    const amp = fill > 0.88 ? 5.5 : fill > 0.45 ? 3.5 : 2;
    const surfY  = IT_Y + I_H * (1 - Math.min(fill, 1.0));
    const clampY = Math.max(surfY, IT_Y - 7);
    let d = "";
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const x = 16 + t * 116;
      const y = clampY + amp * Math.sin(p + t * Math.PI * 2);
      d += i === 0 ? `M ${x.toFixed(1)},${y.toFixed(1)}` : ` L ${x.toFixed(1)},${y.toFixed(1)}`;
    }
    d += ` L 132,${IB_Y + 8} L 16,${IB_Y + 8} Z`;
    return { d };
  });

  // ── Mouth (derived string reused for halo + stroke) ──────────────────────
  const mouthD = useDerivedValue(() => {
    "worklet";
    const fill = fillLevel.value;
    const over = fill > 1.04;
    const spread = 15;
    // Sad: more pronounced downward arc; happy: upward
    const ctrl = over
      ? MOUTH_Y - 14   // deep frown
      : MOUTH_Y + 8 + fill * 8;
    return `M ${CX - spread},${MOUTH_Y} Q ${CX},${ctrl.toFixed(1)} ${CX + spread},${MOUTH_Y}`;
  });
  const mouthHaloProps = useAnimatedProps(() => ({ d: mouthD.value }));
  const mouthLineProps = useAnimatedProps(() => ({ d: mouthD.value }));

  // ── Eye squeeze ──────────────────────────────────────────────────────────
  const eyeRy = useDerivedValue(() => fillLevel.value > 1.04 ? 2.2 : 5);
  const eyeLProps = useAnimatedProps(() => ({ ry: eyeRy.value }));
  const eyeRProps = useAnimatedProps(() => ({ ry: eyeRy.value }));

  // ── Cheek blush ──────────────────────────────────────────────────────────
  const cheekProps = useAnimatedProps(() => {
    const f = fillLevel.value;
    return {
      opacity: f > 1.04 || f < 0.15 ? 0
        : interpolate(f, [0.15, 0.6], [0, 0.48]),
    };
  });

  // ── Teardrop drips ───────────────────────────────────────────────────────
  const drip1Cy = useSharedValue(DRIP_START);
  const drip2Cy = useSharedValue(DRIP_START);
  useEffect(() => {
    if (isOver) {
      drip1Cy.value = withRepeat(
        withSequence(
          withTiming(DRIP_END, { duration: 1400, easing: Easing.in(Easing.quad) }),
          withTiming(DRIP_START, { duration: 0 })
        ), -1, false
      );
      drip2Cy.value = withDelay(730,
        withRepeat(
          withSequence(
            withTiming(DRIP_END, { duration: 1700, easing: Easing.in(Easing.quad) }),
            withTiming(DRIP_START, { duration: 0 })
          ), -1, false
        )
      );
    } else {
      drip1Cy.value = DRIP_START;
      drip2Cy.value = DRIP_START;
    }
  }, [isOver]);

  // Teardrop path helper (computed inside worklet)
  const drip1Props = useAnimatedProps(() => {
    "worklet";
    const cy = drip1Cy.value;
    const t  = (cy - DRIP_START) / (DRIP_END - DRIP_START);
    const r  = 2.8 + t * 2.6;
    const h  = r * 2.6;
    const tx = DRIP_L;
    const tipY = cy - h;
    const op = t < 0.07 ? t / 0.07 : t > 0.87 ? (1 - t) / 0.13 : 1;
    const d =
      `M ${tx},${tipY} ` +
      `C ${tx - r * 0.4},${tipY + h * 0.35} ${tx - r},${cy - r * 0.35} ${tx - r},${cy} ` +
      `C ${tx - r},${cy + r} ${tx + r},${cy + r} ${tx + r},${cy} ` +
      `C ${tx + r},${cy - r * 0.35} ${tx + r * 0.4},${tipY + h * 0.35} ${tx},${tipY} Z`;
    return { d, opacity: op };
  });

  const drip2Props = useAnimatedProps(() => {
    "worklet";
    const cy = drip2Cy.value;
    const t  = (cy - DRIP_START) / (DRIP_END - DRIP_START);
    const r  = 2.5 + t * 2.2;
    const h  = r * 2.6;
    const tx = DRIP_R;
    const tipY = cy - h;
    const op = t < 0.07 ? t / 0.07 : t > 0.87 ? (1 - t) / 0.13 : 1;
    const d =
      `M ${tx},${tipY} ` +
      `C ${tx - r * 0.4},${tipY + h * 0.35} ${tx - r},${cy - r * 0.35} ${tx - r},${cy} ` +
      `C ${tx - r},${cy + r} ${tx + r},${cy + r} ${tx + r},${cy} ` +
      `C ${tx + r},${cy - r * 0.35} ${tx + r * 0.4},${tipY + h * 0.35} ${tx},${tipY} Z`;
    return { d, opacity: op };
  });

  // Saucer puddle (near left drip)
  const puddleR = useSharedValue(0);
  useEffect(() => {
    if (isOver) {
      puddleR.value = withRepeat(
        withSequence(
          withTiming(12, { duration: 850, easing: Easing.out(Easing.quad) }),
          withTiming(8, { duration: 650, easing: Easing.inOut(Easing.sin) })
        ), -1, true
      );
    } else {
      puddleR.value = 0;
    }
  }, [isOver]);
  const puddleProps = useAnimatedProps(() => ({
    rx: puddleR.value, ry: puddleR.value * 0.36,
    opacity: puddleR.value > 0 ? 0.5 : 0,
  }));

  // ── Steam / angry smoke ───────────────────────────────────────────────────
  const steamBob = useSharedValue(0);
  useEffect(() => {
    steamBob.value = withRepeat(
      withTiming(1, { duration: isOver ? 1200 : 1900, easing: Easing.inOut(Easing.sin) }),
      -1, true
    );
  }, [isOver]);

  const smoke1Props = useAnimatedProps(() => ({
    opacity: interpolate(steamBob.value, [0, 0.5, 1], [0.7, 0.15, 0.7]),
  }));
  const smoke2Props = useAnimatedProps(() => ({
    opacity: interpolate(steamBob.value, [0, 0.5, 1], [0.15, 0.7, 0.15]),
  }));

  // Tears (static teardrop shapes under eyes when sad)
  const tearL = `M ${EYE_L + 1},${EYE_Y + 10} C ${EYE_L - 2},${EYE_Y + 16} ${EYE_L - 3},${EYE_Y + 19} ${EYE_L},${EYE_Y + 21} C ${EYE_L + 3},${EYE_Y + 19} ${EYE_L + 2},${EYE_Y + 16} ${EYE_L + 1},${EYE_Y + 10} Z`;
  const tearR = `M ${EYE_R - 1},${EYE_Y + 10} C ${EYE_R - 2},${EYE_Y + 16} ${EYE_R - 3},${EYE_Y + 19} ${EYE_R},${EYE_Y + 21} C ${EYE_R + 3},${EYE_Y + 19} ${EYE_R + 2},${EYE_Y + 16} ${EYE_R - 1},${EYE_Y + 10} Z`;

  // ── Colors ───────────────────────────────────────────────────────────────
  const isOverColor   = colors.destructive;
  const strokeColor   = isOver ? isOverColor : "#7A5030";
  const eyeColor      = isOver ? isOverColor : "#2C1005";
  const mouthColor    = isOver ? isOverColor : "#2C1005";
  const liquidColor   = "#2A0F04";
  const interiorBg    = "#F4E8D3";
  const smokeColor    = isOver ? "#8B2020" : colors.latte;

  // Saucer palette: warm taupe, not brown
  const saucerDeep   = isOver ? "#D4736A" : "#BF9070";
  const saucerMid    = isOver ? "#E8A090" : "#D4AB88";
  const saucerLight  = isOver ? "#F5C8C0" : "#EDD8BC";

  return (
    <View style={{ width: SVG_W, height: SVG_H }}>
      <Svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`}>
        <Defs>
          <ClipPath id="cupClip">
            <Path d={CUP_CLIP} />
          </ClipPath>

          <SvgLinearGradient id="cupGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"    stopColor="#FFFFFF"    stopOpacity="1" />
            <Stop offset="0.35" stopColor="#FEFAF5"    stopOpacity="1" />
            <Stop offset="1"    stopColor="#EDD9BC"    stopOpacity="1" />
          </SvgLinearGradient>

          <SvgLinearGradient id="sheenGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0"    stopColor="#FFFFFF" stopOpacity="0.28" />
            <Stop offset="0.22" stopColor="#FFFFFF" stopOpacity="0"   />
          </SvgLinearGradient>

          {/* Handle: warm cream outer, caramel inner edge */}
          <SvgLinearGradient id="handleGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0"   stopColor="#FEFCF8" stopOpacity="1" />
            <Stop offset="0.5" stopColor="#F0E0C4" stopOpacity="1" />
            <Stop offset="1"   stopColor="#D8C09A" stopOpacity="1" />
          </SvgLinearGradient>

          <SvgLinearGradient id="liquidGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"    stopColor="#5C2006" stopOpacity="0.65" />
            <Stop offset="0.1"  stopColor={liquidColor} stopOpacity="1" />
            <Stop offset="1"    stopColor={liquidColor} stopOpacity="1" />
          </SvgLinearGradient>
        </Defs>

        {/* ── Ground shadow ─────────────────────────────────────────────── */}
        <Ellipse cx={CX} cy={BOT_Y + 35} rx={70} ry={7} fill="#000000" opacity={0.07} />

        {/* ── Saucer (layered for ceramic depth) ───────────────────────── */}
        {/* Outer plate shadow rim */}
        <Ellipse cx={CX} cy={BOT_Y + 28} rx={66} ry={12} fill={saucerDeep}  opacity={0.85} />
        {/* Main saucer top surface */}
        <Ellipse cx={CX} cy={BOT_Y + 25} rx={66} ry={11} fill={saucerLight} opacity={1}    />
        {/* Concentric ring (the raised ring where cup rests) */}
        <Ellipse cx={CX} cy={BOT_Y + 24} rx={55} ry={8}  fill={saucerMid}   opacity={0.9}  />
        <Ellipse cx={CX} cy={BOT_Y + 23} rx={54} ry={7}  fill={saucerLight} opacity={0.7}  />
        {/* Inner well */}
        <Ellipse cx={CX} cy={BOT_Y + 22} rx={38} ry={5}  fill={saucerDeep}  opacity={0.35} />
        {/* Saucer highlight arc (top-left gloss) */}
        <Ellipse cx={CX - 16} cy={BOT_Y + 21} rx={20} ry={3} fill="#FFFFFF" opacity={0.3}  />

        {/* Saucer puddle from drips */}
        <AnimatedEllipse
          animatedProps={puddleProps}
          cx={DRIP_L + 8}
          cy={BOT_Y + 24}
          fill={liquidColor}
        />

        {/* ── Teardrop drips ────────────────────────────────────────────── */}
        <AnimatedPath animatedProps={drip1Props} fill={liquidColor} />
        <AnimatedPath animatedProps={drip2Props} fill={liquidColor} />

        {/* ── Handle (premium D-ring, behind cup body) ──────────────────── */}
        <Path d={HANDLE_OUTER} fill="url(#handleGrad)" />
        {/* Handle outline */}
        <Path d={HANDLE_OUTER} fill="none" stroke={strokeColor} strokeWidth={1.3} opacity={0.4} />
        {/* Handle inner highlight (the shiny top edge of the loop) */}
        <Path
          d={`M ${HX + 4},${RIM_Y + 24} C ${HX + 16},${RIM_Y + 20} ${HX + 30},${RIM_Y + 20} ${HX + 38},${RIM_Y + 30}`}
          fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.55}
        />

        {/* ── Cup body ─────────────────────────────────────────────────── */}
        <Path d={CUP_BODY} fill="url(#cupGrad)" />

        {/* ── Interior clip group ───────────────────────────────────────── */}
        <G clipPath="url(#cupClip)">
          <Path d={CUP_CLIP} fill={interiorBg} />
          <AnimatedPath animatedProps={liquidProps} fill="url(#liquidGrad)" opacity={0.96} />
        </G>

        {/* ── Left sheen over cup ───────────────────────────────────────── */}
        <Path d={CUP_BODY} fill="url(#sheenGrad)" />
        <Path d={CUP_BODY} fill="none" stroke={strokeColor} strokeWidth={1.8} opacity={0.45} />

        {/* ── Rim (3-D ellipses) ────────────────────────────────────────── */}
        <Ellipse cx={CX} cy={RIM_Y} rx={50}  ry={9}   fill={isOver ? isOverColor : colors.primary} opacity={0.25} />
        <Ellipse cx={CX} cy={RIM_Y} rx={47}  ry={7}   fill="#FFFFFF"      opacity={0.55} />
        <Ellipse cx={CX} cy={RIM_Y} rx={43}  ry={5}   fill={isEmpty ? interiorBg : liquidColor} opacity={0.82} />
        <Ellipse cx={CX} cy={RIM_Y - 1} rx={39} ry={2.8} fill="#FFFFFF"   opacity={isEmpty ? 0.55 : 0.08} />

        {/* ── Angry smoke / happy steam ─────────────────────────────────── */}
        {(isFull || isOver) && (
          <G>
            {isOver ? (
              /* Angry smoke: squiggly dark puffs from rim sides */
              <>
                <AnimatedPath
                  animatedProps={smoke1Props}
                  d={`M ${CX - 28},${RIM_Y - 2} C ${CX - 36},${RIM_Y - 10} ${CX - 22},${RIM_Y - 18} ${CX - 30},${RIM_Y - 28} C ${CX - 36},${RIM_Y - 36} ${CX - 22},${RIM_Y - 42} ${CX - 28},${RIM_Y - 50}`}
                  stroke={smokeColor} strokeWidth={3} fill="none" strokeLinecap="round"
                />
                <AnimatedPath
                  animatedProps={smoke2Props}
                  d={`M ${CX + 28},${RIM_Y - 2} C ${CX + 36},${RIM_Y - 10} ${CX + 22},${RIM_Y - 18} ${CX + 30},${RIM_Y - 28} C ${CX + 36},${RIM_Y - 36} ${CX + 22},${RIM_Y - 42} ${CX + 28},${RIM_Y - 50}`}
                  stroke={smokeColor} strokeWidth={3} fill="none" strokeLinecap="round"
                />
                {/* Frustration marks — angular zigzag lines */}
                <AnimatedPath
                  animatedProps={smoke1Props}
                  d={`M ${CX - 48},${RIM_Y + 14} L ${CX - 40},${RIM_Y + 8} L ${CX - 46},${RIM_Y + 2}`}
                  stroke={smokeColor} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round"
                />
                <AnimatedPath
                  animatedProps={smoke2Props}
                  d={`M ${CX + 46},${RIM_Y + 14} L ${CX + 38},${RIM_Y + 8} L ${CX + 44},${RIM_Y + 2}`}
                  stroke={smokeColor} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round"
                />
              </>
            ) : (
              /* Happy steam: gentle wisps */
              <>
                <AnimatedPath
                  animatedProps={smoke1Props}
                  d={`M ${CX - 22},${RIM_Y - 2} C ${CX - 29},${RIM_Y - 14} ${CX - 15},${RIM_Y - 24} ${CX - 22},${RIM_Y - 36}`}
                  stroke={smokeColor} strokeWidth={2.3} fill="none" strokeLinecap="round"
                />
                <AnimatedPath
                  animatedProps={smoke2Props}
                  d={`M ${CX},${RIM_Y - 5} C ${CX - 7},${RIM_Y - 18} ${CX + 7},${RIM_Y - 28} ${CX},${RIM_Y - 40}`}
                  stroke={smokeColor} strokeWidth={2.3} fill="none" strokeLinecap="round"
                />
                <AnimatedPath
                  animatedProps={smoke1Props}
                  d={`M ${CX + 22},${RIM_Y - 2} C ${CX + 29},${RIM_Y - 14} ${CX + 15},${RIM_Y - 24} ${CX + 22},${RIM_Y - 36}`}
                  stroke={smokeColor} strokeWidth={2.3} fill="none" strokeLinecap="round"
                />
              </>
            )}
          </G>
        )}

        {/* ── Eyebrows ─────────────────────────────────────────────────── */}
        {/* White halo first */}
        <Path
          d={isOver
            ? `M ${EYE_L - 9},${EYE_Y - 13} Q ${EYE_L},${EYE_Y - 7} ${EYE_L + 9},${EYE_Y - 12}`
            : `M ${EYE_L - 9},${EYE_Y - 11} Q ${EYE_L},${EYE_Y - 17} ${EYE_L + 9},${EYE_Y - 11}`}
          stroke="#FFFFFF" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.75}
        />
        <Path
          d={isOver
            ? `M ${EYE_R - 9},${EYE_Y - 12} Q ${EYE_R},${EYE_Y - 7} ${EYE_R + 9},${EYE_Y - 13}`
            : `M ${EYE_R - 9},${EYE_Y - 11} Q ${EYE_R},${EYE_Y - 17} ${EYE_R + 9},${EYE_Y - 11}`}
          stroke="#FFFFFF" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.75}
        />
        {/* Actual brows */}
        <Path
          d={isOver
            ? `M ${EYE_L - 9},${EYE_Y - 13} Q ${EYE_L},${EYE_Y - 7} ${EYE_L + 9},${EYE_Y - 12}`
            : `M ${EYE_L - 9},${EYE_Y - 11} Q ${EYE_L},${EYE_Y - 17} ${EYE_L + 9},${EYE_Y - 11}`}
          stroke={eyeColor} strokeWidth={2.2} fill="none" strokeLinecap="round" opacity={0.8}
        />
        <Path
          d={isOver
            ? `M ${EYE_R - 9},${EYE_Y - 12} Q ${EYE_R},${EYE_Y - 7} ${EYE_R + 9},${EYE_Y - 13}`
            : `M ${EYE_R - 9},${EYE_Y - 11} Q ${EYE_R},${EYE_Y - 17} ${EYE_R + 9},${EYE_Y - 11}`}
          stroke={eyeColor} strokeWidth={2.2} fill="none" strokeLinecap="round" opacity={0.8}
        />

        {/* ── Eyes: white halo → pupil → sparkle ───────────────────────── */}
        <Circle cx={EYE_L} cy={EYE_Y} r={8.5} fill="#FFFFFF" opacity={0.93} />
        <AnimatedEllipse animatedProps={eyeLProps} cx={EYE_L} cy={EYE_Y} rx={5} fill={eyeColor} />
        <Circle cx={EYE_L + 3} cy={EYE_Y - 3} r={2} fill="#FFFFFF" opacity={0.95} />

        <Circle cx={EYE_R} cy={EYE_Y} r={8.5} fill="#FFFFFF" opacity={0.93} />
        <AnimatedEllipse animatedProps={eyeRProps} cx={EYE_R} cy={EYE_Y} rx={5} fill={eyeColor} />
        <Circle cx={EYE_R + 3} cy={EYE_Y - 3} r={2} fill="#FFFFFF" opacity={0.95} />

        {/* ── Tears (cute teardrop under each eye when sad) ─────────────── */}
        {isOver && (
          <>
            <Path d={tearL} fill="#6AAAD4" opacity={0.82} />
            <Path d={tearR} fill="#6AAAD4" opacity={0.82} />
          </>
        )}

        {/* ── Rosy cheeks ──────────────────────────────────────────────── */}
        <AnimatedEllipse animatedProps={cheekProps}
          cx={EYE_L - 13} cy={EYE_Y + 10} rx={9} ry={5.5} fill="#E8836A" />
        <AnimatedEllipse animatedProps={cheekProps}
          cx={EYE_R + 13} cy={EYE_Y + 10} rx={9} ry={5.5} fill="#E8836A" />

        {/* ── Mouth: white halo then colored stroke ─────────────────────── */}
        <AnimatedPath animatedProps={mouthHaloProps}
          stroke="#FFFFFF" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.85} />
        <AnimatedPath animatedProps={mouthLineProps}
          stroke={mouthColor} strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.9} />
      </Svg>
    </View>
  );
}
