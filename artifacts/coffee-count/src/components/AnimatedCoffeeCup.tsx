/**
 * AnimatedCoffeeCup — v4
 *  ✅ Kept: layered ceramic saucer, teardrop drips + pearl highlights, tears
 *  ❌ Removed: all steam/smoke, frustration marks
 *  ✨ New: thin elegant C-arc handle (fine china style), richer drop highlights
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

const CX    = 72;
const RIM_Y = 44;
const BOT_Y = 148;

const RL = 22; const RR = 122;
const BL = 34; const BR = 110;

const IL = 28;  const IR = 116;
const IBL = 38; const IBR = 106;
const IT_Y = 52; const IB_Y = 143;
const I_H  = IB_Y - IT_Y; // 91

// Face anchors
const EYE_L = CX - 17;
const EYE_R = CX + 17;
const EYE_Y = 83;
const MOUTH_Y = 103;

// Drip x (outside cup walls)
const DRIP_L = RL - 8;   // 14
const DRIP_R = RR + 8;   // 130
const DRIP_START = RIM_Y + 8;  // 52
const DRIP_END   = BOT_Y + 22; // 170

// ─── Cup outer silhouette ────────────────────────────────────────────────────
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

// Handle: simple elegant C-arc (2 strokes — main + inner highlight)
// A clean single continuous arc like fine bone china
// Max x = RR + 44 = 166, well within SVG_W=174
const HA_X = RR + 1;   // 123 — attachment x on the cup wall
const HA_TOP = RIM_Y + 26; // 70
const HA_BOT = RIM_Y + 80; // 124
const HA_OUT = RR + 46;    // 168 — outer-most x of the arc

// ─── Component ───────────────────────────────────────────────────────────────
interface Props {
  current: number;
  goal: number;
}

export function AnimatedCoffeeCup({ current, goal }: Props) {
  const colors = useColors();

  const rawProgress = goal > 0 ? current / goal : 0;
  const isOver  = current > goal && goal > 0;
  const isEmpty = current === 0;

  // ── Fill (ease-out, no overshoot) ───────────────────────────────────────
  const fillLevel = useSharedValue(0);
  useEffect(() => {
    fillLevel.value = withTiming(Math.min(rawProgress, 1.25), {
      duration: 700,
      easing: Easing.out(Easing.cubic),
    });
  }, [rawProgress]);

  // ── Wave phase ──────────────────────────────────────────────────────────
  const phase = useSharedValue(0);
  useEffect(() => {
    phase.value = withRepeat(
      withTiming(Math.PI * 2, { duration: 2800, easing: Easing.linear }),
      -1, false
    );
  }, []);

  // ── Liquid path ─────────────────────────────────────────────────────────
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
      const x = 14 + t * 116;
      const y = clampY + amp * Math.sin(p + t * Math.PI * 2);
      d += i === 0 ? `M ${x.toFixed(1)},${y.toFixed(1)}` : ` L ${x.toFixed(1)},${y.toFixed(1)}`;
    }
    d += ` L 130,${IB_Y + 8} L 14,${IB_Y + 8} Z`;
    return { d };
  });

  // ── Mouth ───────────────────────────────────────────────────────────────
  const mouthD = useDerivedValue(() => {
    "worklet";
    const fill = fillLevel.value;
    const over = fill > 1.04;
    const spread = 15;
    const ctrl = over ? MOUTH_Y - 14 : MOUTH_Y + 8 + fill * 8;
    return `M ${CX - spread},${MOUTH_Y} Q ${CX},${ctrl.toFixed(1)} ${CX + spread},${MOUTH_Y}`;
  });
  const mouthHaloProps = useAnimatedProps(() => ({ d: mouthD.value }));
  const mouthLineProps = useAnimatedProps(() => ({ d: mouthD.value }));

  // ── Eye squeeze ─────────────────────────────────────────────────────────
  const eyeRy = useDerivedValue(() => fillLevel.value > 1.04 ? 2.2 : 5);
  const eyeLProps = useAnimatedProps(() => ({ ry: eyeRy.value }));
  const eyeRProps = useAnimatedProps(() => ({ ry: eyeRy.value }));

  // ── Cheek blush ─────────────────────────────────────────────────────────
  const cheekProps = useAnimatedProps(() => {
    const f = fillLevel.value;
    return {
      opacity: f > 1.04 || f < 0.15 ? 0
        : interpolate(f, [0.15, 0.6], [0, 0.48]),
    };
  });

  // ── Teardrop drips ──────────────────────────────────────────────────────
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

  // Drip 1 body (left)
  const drip1BodyProps = useAnimatedProps(() => {
    "worklet";
    const cy = drip1Cy.value;
    const t  = (cy - DRIP_START) / (DRIP_END - DRIP_START);
    const r  = 3.2 + t * 2.8;
    const h  = r * 2.8;
    const tipY = cy - h;
    const op = t < 0.07 ? t / 0.07 : t > 0.87 ? (1 - t) / 0.13 : 1;
    const cx = DRIP_L;
    const d =
      `M ${cx},${tipY} ` +
      `C ${cx - r * 0.38},${tipY + h * 0.36} ${cx - r},${cy - r * 0.38} ${cx - r},${cy} ` +
      `C ${cx - r},${cy + r} ${cx + r},${cy + r} ${cx + r},${cy} ` +
      `C ${cx + r},${cy - r * 0.38} ${cx + r * 0.38},${tipY + h * 0.36} ${cx},${tipY} Z`;
    return { d, opacity: op };
  });

  // Drip 1 pearl highlight (left)
  const drip1HighlightProps = useAnimatedProps(() => {
    "worklet";
    const cy = drip1Cy.value;
    const t  = (cy - DRIP_START) / (DRIP_END - DRIP_START);
    const r  = 3.2 + t * 2.8;
    const op = t < 0.07 ? (t / 0.07) * 0.72 : t > 0.87 ? ((1 - t) / 0.13) * 0.72 : 0.72;
    return { cx: DRIP_L - r * 0.3, cy: cy - r * 0.42, rx: r * 0.42, ry: r * 0.28, opacity: op };
  });

  // Drip 2 body (right)
  const drip2BodyProps = useAnimatedProps(() => {
    "worklet";
    const cy = drip2Cy.value;
    const t  = (cy - DRIP_START) / (DRIP_END - DRIP_START);
    const r  = 3.2 + t * 2.8;
    const h  = r * 2.8;
    const tipY = cy - h;
    const op = t < 0.07 ? t / 0.07 : t > 0.87 ? (1 - t) / 0.13 : 1;
    const cx = DRIP_R;
    const d =
      `M ${cx},${tipY} ` +
      `C ${cx - r * 0.38},${tipY + h * 0.36} ${cx - r},${cy - r * 0.38} ${cx - r},${cy} ` +
      `C ${cx - r},${cy + r} ${cx + r},${cy + r} ${cx + r},${cy} ` +
      `C ${cx + r},${cy - r * 0.38} ${cx + r * 0.38},${tipY + h * 0.36} ${cx},${tipY} Z`;
    return { d, opacity: op };
  });

  // Drip 2 pearl highlight (right)
  const drip2HighlightProps = useAnimatedProps(() => {
    "worklet";
    const cy = drip2Cy.value;
    const t  = (cy - DRIP_START) / (DRIP_END - DRIP_START);
    const r  = 3.2 + t * 2.8;
    const op = t < 0.07 ? (t / 0.07) * 0.72 : t > 0.87 ? ((1 - t) / 0.13) * 0.72 : 0.72;
    return { cx: DRIP_R - r * 0.3, cy: cy - r * 0.42, rx: r * 0.42, ry: r * 0.28, opacity: op };
  });

  // Saucer puddle
  const puddleR = useSharedValue(0);
  useEffect(() => {
    if (isOver) {
      puddleR.value = withRepeat(
        withSequence(
          withTiming(12, { duration: 850, easing: Easing.out(Easing.quad) }),
          withTiming(8,  { duration: 650, easing: Easing.inOut(Easing.sin) })
        ), -1, true
      );
    } else {
      puddleR.value = 0;
    }
  }, [isOver]);
  const puddleProps = useAnimatedProps(() => ({
    rx: puddleR.value, ry: puddleR.value * 0.36,
    opacity: puddleR.value > 0 ? 0.52 : 0,
  }));

  // Tear shapes (static when over)
  const tearPath = (ex: number) =>
    `M ${ex},${EYE_Y + 10} ` +
    `C ${ex - 3},${EYE_Y + 16} ${ex - 3.5},${EYE_Y + 20} ${ex},${EYE_Y + 22} ` +
    `C ${ex + 3.5},${EYE_Y + 20} ${ex + 3},${EYE_Y + 16} ${ex},${EYE_Y + 10} Z`;

  // ── Colors ──────────────────────────────────────────────────────────────
  const strokeColor  = isOver ? colors.destructive : "#7A5030";
  const handleColor  = isOver ? colors.destructive : "#B8855A"; // warm caramel handle
  const eyeColor     = isOver ? colors.destructive : "#2C1005";
  const mouthColor   = isOver ? colors.destructive : "#2C1005";
  const liquidColor  = "#2A0F04";
  const interiorBg   = "#F4E8D3";

  const saucerDeep   = isOver ? "#C4736A" : "#BF9070";
  const saucerMid    = isOver ? "#E8A090" : "#D4AB88";
  const saucerLight  = isOver ? "#F5C8C0" : "#EDDBBC";

  return (
    <View style={{ width: SVG_W, height: SVG_H }}>
      <Svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`}>
        <Defs>
          <ClipPath id="cupClip">
            <Path d={CUP_CLIP} />
          </ClipPath>

          <SvgLinearGradient id="cupGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"    stopColor="#FFFFFF"  stopOpacity="1" />
            <Stop offset="0.35" stopColor="#FEFAF5"  stopOpacity="1" />
            <Stop offset="1"    stopColor="#EDD9BC"  stopOpacity="1" />
          </SvgLinearGradient>

          <SvgLinearGradient id="sheenGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0"    stopColor="#FFFFFF" stopOpacity="0.3"  />
            <Stop offset="0.22" stopColor="#FFFFFF" stopOpacity="0"    />
          </SvgLinearGradient>

          <SvgLinearGradient id="liquidGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"    stopColor="#5C2006" stopOpacity="0.65" />
            <Stop offset="0.12" stopColor={liquidColor} stopOpacity="1" />
            <Stop offset="1"    stopColor={liquidColor} stopOpacity="1" />
          </SvgLinearGradient>

          {/* Rich amber gradient for the drops */}
          <SvgLinearGradient id="dropGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"   stopColor="#7A3010" stopOpacity="1" />
            <Stop offset="0.4" stopColor="#2A0F04" stopOpacity="1" />
            <Stop offset="1"   stopColor="#1A0802" stopOpacity="1" />
          </SvgLinearGradient>
        </Defs>

        {/* ── Ground shadow ───────────────────────────────────────────── */}
        <Ellipse cx={CX} cy={BOT_Y + 37} rx={68} ry={7} fill="#000000" opacity={0.07} />

        {/* ── Ceramic saucer (6-layer depth) ──────────────────────────── */}
        <Ellipse cx={CX} cy={BOT_Y + 30} rx={66} ry={12} fill={saucerDeep}  opacity={0.88} />
        <Ellipse cx={CX} cy={BOT_Y + 27} rx={66} ry={11} fill={saucerLight} opacity={1}    />
        <Ellipse cx={CX} cy={BOT_Y + 26} rx={55} ry={8}  fill={saucerMid}   opacity={0.9}  />
        <Ellipse cx={CX} cy={BOT_Y + 25} rx={54} ry={7}  fill={saucerLight} opacity={0.7}  />
        <Ellipse cx={CX} cy={BOT_Y + 24} rx={38} ry={5}  fill={saucerDeep}  opacity={0.32} />
        <Ellipse cx={CX - 16} cy={BOT_Y + 23} rx={20} ry={3} fill="#FFFFFF" opacity={0.3}  />

        {/* Saucer puddle */}
        <AnimatedEllipse
          animatedProps={puddleProps}
          cx={DRIP_L + 10}
          cy={BOT_Y + 26}
          fill={liquidColor}
        />

        {/* ── Teardrop drips with pearl highlight ─────────────────────── */}
        <AnimatedPath animatedProps={drip1BodyProps} fill="url(#dropGrad)" />
        <AnimatedEllipse animatedProps={drip1HighlightProps} fill="#FFFFFF" />

        <AnimatedPath animatedProps={drip2BodyProps} fill="url(#dropGrad)" />
        <AnimatedEllipse animatedProps={drip2HighlightProps} fill="#FFFFFF" />

        {/* ── Handle — thin elegant C-arc, fine china style ───────────── */}
        {/* Outer stroke (warm caramel) */}
        <Path
          d={`M ${HA_X},${HA_TOP} C ${HA_OUT},${HA_TOP} ${HA_OUT},${HA_BOT} ${HA_X},${HA_BOT}`}
          fill="none"
          stroke={handleColor}
          strokeWidth={7}
          strokeLinecap="round"
        />
        {/* Mid layer (cream-white, slightly narrower) — gives cylindrical volume */}
        <Path
          d={`M ${HA_X},${HA_TOP + 1} C ${HA_OUT - 4},${HA_TOP + 2} ${HA_OUT - 4},${HA_BOT - 2} ${HA_X},${HA_BOT - 1}`}
          fill="none"
          stroke="#F4E2C8"
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        {/* Top shine line — bright specular highlight along outer edge */}
        <Path
          d={`M ${HA_X},${HA_TOP + 2} C ${HA_OUT - 2},${HA_TOP + 2} ${HA_OUT - 2},${HA_TOP + 30} ${HA_OUT - 4},${HA_TOP + 42}`}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={1.5}
          strokeLinecap="round"
          opacity={0.65}
        />

        {/* ── Cup body ────────────────────────────────────────────────── */}
        <Path d={CUP_BODY} fill="url(#cupGrad)" />

        {/* ── Interior clip: cream base + rising espresso ──────────────── */}
        <G clipPath="url(#cupClip)">
          <Path d={CUP_CLIP} fill={interiorBg} />
          <AnimatedPath animatedProps={liquidProps} fill="url(#liquidGrad)" opacity={0.96} />
        </G>

        {/* ── Left-side gloss sheen ────────────────────────────────────── */}
        <Path d={CUP_BODY} fill="url(#sheenGrad)" />
        <Path d={CUP_BODY} fill="none" stroke={strokeColor} strokeWidth={1.8} opacity={0.45} />

        {/* ── Rim (3-D depth ellipses) ─────────────────────────────────── */}
        <Ellipse cx={CX} cy={RIM_Y} rx={48}  ry={9}   fill={isOver ? colors.destructive : colors.primary} opacity={0.24} />
        <Ellipse cx={CX} cy={RIM_Y} rx={45}  ry={7}   fill="#FFFFFF"      opacity={0.55} />
        <Ellipse cx={CX} cy={RIM_Y} rx={41}  ry={5}   fill={isEmpty ? interiorBg : liquidColor} opacity={0.82} />
        <Ellipse cx={CX} cy={RIM_Y - 1} rx={37} ry={2.8} fill="#FFFFFF"   opacity={isEmpty ? 0.55 : 0.08} />

        {/* ── Eyebrows (happy arch / sad inner-raised) ─────────────────── */}
        {[EYE_L, EYE_R].map((ex, i) => {
          const flip = i === 1 ? -1 : 1;
          const d = isOver
            ? `M ${ex - 9 * flip},${EYE_Y - 13} Q ${ex},${EYE_Y - 7} ${ex + 9 * flip},${EYE_Y - 12}`
            : `M ${ex - 9},${EYE_Y - 11} Q ${ex},${EYE_Y - 17} ${ex + 9},${EYE_Y - 11}`;
          return (
            <G key={i}>
              <Path d={d} stroke="#FFFFFF"  strokeWidth={5}   fill="none" strokeLinecap="round" opacity={0.75} />
              <Path d={d} stroke={eyeColor} strokeWidth={2.2} fill="none" strokeLinecap="round" opacity={0.82} />
            </G>
          );
        })}

        {/* ── Eyes: white halo → dark oval → sparkle dot ───────────────── */}
        <Circle cx={EYE_L} cy={EYE_Y} r={8.5} fill="#FFFFFF" opacity={0.93} />
        <AnimatedEllipse animatedProps={eyeLProps} cx={EYE_L} cy={EYE_Y} rx={5} fill={eyeColor} />
        <Circle cx={EYE_L + 3} cy={EYE_Y - 3} r={2} fill="#FFFFFF" opacity={0.95} />

        <Circle cx={EYE_R} cy={EYE_Y} r={8.5} fill="#FFFFFF" opacity={0.93} />
        <AnimatedEllipse animatedProps={eyeRProps} cx={EYE_R} cy={EYE_Y} rx={5} fill={eyeColor} />
        <Circle cx={EYE_R + 3} cy={EYE_Y - 3} r={2} fill="#FFFFFF" opacity={0.95} />

        {/* ── Anime tear drops (sky blue, one under each eye) ──────────── */}
        {isOver && (
          <>
            <Path d={tearPath(EYE_L + 1)} fill="#6AAAD4" opacity={0.85} />
            <Path d={tearPath(EYE_R - 1)} fill="#6AAAD4" opacity={0.85} />
          </>
        )}

        {/* ── Rosy cheeks (fade in as cup fills) ───────────────────────── */}
        <AnimatedEllipse animatedProps={cheekProps}
          cx={EYE_L - 14} cy={EYE_Y + 10} rx={9} ry={5.5} fill="#E8836A" />
        <AnimatedEllipse animatedProps={cheekProps}
          cx={EYE_R + 14} cy={EYE_Y + 10} rx={9} ry={5.5} fill="#E8836A" />

        {/* ── Mouth: white halo + colored arc ──────────────────────────── */}
        <AnimatedPath animatedProps={mouthHaloProps}
          stroke="#FFFFFF" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.85} />
        <AnimatedPath animatedProps={mouthLineProps}
          stroke={mouthColor} strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.9} />
      </Svg>
    </View>
  );
}
