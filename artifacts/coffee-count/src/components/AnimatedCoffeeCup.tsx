/**
 * AnimatedCoffeeCup — v5
 *  - Cup ~12% larger
 *  - No saucer: just a soft ground shadow
 *  - Premium spill puddle on ground when over goal
 *  - New handle: thick layered strokes for 3-D depth (classic mug)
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

// ─── Canvas Dimensions ───────────────────────────────────────────────────────
const SVG_W = 200;
const SVG_H = 220;

// ─── Cup Geometry (~12 % larger than v4) ────────────────────────────────────
const CX    = 84;   // cup horizontal centre
const RIM_Y = 34;   // top rim y
const BOT_Y = 158;  // outer cup bottom y  (height 124 vs old 104)

const RL = 26; const RR = 142;   // rim left / right  (span 116 vs old 100)
const BL = 40; const BR = 128;   // bottom outer left / right

// Interior
const IL  = 32;  const IR  = 136;  // interior top
const IBL = 46;  const IBR = 122;  // interior bottom
const IT_Y = 42; const IB_Y = 152;
const I_H  = IB_Y - IT_Y;         // 110

// Face anchors
const EYE_L = CX - 19;  // 65
const EYE_R = CX + 19;  // 103
const EYE_Y  = 82;
const MOUTH_Y = 105;

// Drip anchor positions (just outside cup walls)
const DRIP_L = RL - 10;           // 16
const DRIP_R = RR + 10;           // 152
const DRIP_START = RIM_Y + 6;     // 40
const DRIP_END   = BOT_Y + 34;    // 192  (ground level)

// Handle geometry
const HX   = RR + 2;              // 144 — cup wall attachment x
const HT   = RIM_Y + 32;         // 66  — top attach y
const HB   = RIM_Y + 90;         // 124 — bottom attach y
const HOUT = HX + 46;            // 190 — outer arc peak x

// ─── Static path strings ─────────────────────────────────────────────────────
const CUP_BODY =
  `M ${RL},${RIM_Y} L ${RR},${RIM_Y} ` +
  `Q ${RR + 3},${RIM_Y} ${RR + 3},${RIM_Y + 5} ` +
  `C ${RR + 3},${RIM_Y + 30} ${BR + 3},${BOT_Y - 10} ${BR + 2},${BOT_Y - 3} ` +
  `Q ${BR},${BOT_Y + 10} ${CX},${BOT_Y + 12} ` +
  `Q ${BL},${BOT_Y + 10} ${BL - 2},${BOT_Y - 3} ` +
  `C ${BL - 3},${BOT_Y - 10} ${RL - 3},${RIM_Y + 30} ${RL - 3},${RIM_Y + 5} ` +
  `Q ${RL - 3},${RIM_Y} ${RL},${RIM_Y} Z`;

const CUP_CLIP =
  `M ${IL},${IT_Y} L ${IR},${IT_Y} ` +
  `L ${IBR},${IB_Y} ` +
  `Q ${BR - 2},${IB_Y + 6} ${CX},${IB_Y + 8} ` +
  `Q ${BL + 2},${IB_Y + 6} ${IBL},${IB_Y} Z`;

// ─── Component ───────────────────────────────────────────────────────────────
interface Props { current: number; goal: number; }

export function AnimatedCoffeeCup({ current, goal }: Props) {
  const colors = useColors();

  const rawProgress = goal > 0 ? current / goal : 0;
  const isOver  = current > goal && goal > 0;
  const isMet   = current >= goal && goal > 0;
  const isEmpty = current === 0;

  // ── Fill (smooth, no overshoot) ─────────────────────────────────────────
  const fillLevel = useSharedValue(0);
  useEffect(() => {
    fillLevel.value = withTiming(Math.min(rawProgress, 1.25), {
      duration: 700,
      easing: Easing.out(Easing.cubic),
    });
  }, [rawProgress]);

  // ── Wave ────────────────────────────────────────────────────────────────
  const phase = useSharedValue(0);
  useEffect(() => {
    phase.value = withRepeat(
      withTiming(Math.PI * 2, { duration: 2800, easing: Easing.linear }),
      -1, false
    );
  }, []);

  // ── Liquid surface ──────────────────────────────────────────────────────
  const liquidProps = useAnimatedProps(() => {
    "worklet";
    const fill = fillLevel.value;
    if (fill <= 0.005) return { d: "M 0 0" };
    const p    = phase.value;
    const amp  = fill > 0.88 ? 6 : fill > 0.45 ? 4 : 2.2;
    const surfY  = IT_Y + I_H * (1 - Math.min(fill, 1.0));
    const clampY = Math.max(surfY, IT_Y - 8);
    let d = "";
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const x = IL - 6 + t * (IR - IL + 10);
      const y = clampY + amp * Math.sin(p + t * Math.PI * 2);
      d += i === 0 ? `M ${x.toFixed(1)},${y.toFixed(1)}` : ` L ${x.toFixed(1)},${y.toFixed(1)}`;
    }
    d += ` L ${IBR + 2},${IB_Y + 8} L ${IBL - 2},${IB_Y + 8} Z`;
    return { d };
  });

  // ── Mouth ───────────────────────────────────────────────────────────────
  const mouthD = useDerivedValue(() => {
    "worklet";
    const fill = fillLevel.value;
    const over = fill > 1.04;
    const ctrl = over ? MOUTH_Y - 16 : MOUTH_Y + 8 + fill * 8;
    return `M ${CX - 16},${MOUTH_Y} Q ${CX},${ctrl.toFixed(1)} ${CX + 16},${MOUTH_Y}`;
  });
  const mouthHaloProps = useAnimatedProps(() => ({ d: mouthD.value }));
  const mouthLineProps = useAnimatedProps(() => ({ d: mouthD.value }));

  // ── Eyes ────────────────────────────────────────────────────────────────
  const eyeRy = useDerivedValue(() => fillLevel.value > 1.04 ? 2.2 : 5.5);
  const eyeLProps = useAnimatedProps(() => ({ ry: eyeRy.value }));
  const eyeRProps = useAnimatedProps(() => ({ ry: eyeRy.value }));

  // ── Cheeks ──────────────────────────────────────────────────────────────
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
          withTiming(DRIP_END, { duration: 1450, easing: Easing.in(Easing.quad) }),
          withTiming(DRIP_START, { duration: 0 })
        ), -1, false
      );
      drip2Cy.value = withDelay(740,
        withRepeat(
          withSequence(
            withTiming(DRIP_END, { duration: 1750, easing: Easing.in(Easing.quad) }),
            withTiming(DRIP_START, { duration: 0 })
          ), -1, false
        )
      );
    } else {
      drip1Cy.value = DRIP_START;
      drip2Cy.value = DRIP_START;
    }
  }, [isOver]);

  const drip1BodyProps = useAnimatedProps(() => {
    "worklet";
    const cy = drip1Cy.value;
    const t  = (cy - DRIP_START) / (DRIP_END - DRIP_START);
    const r  = 3.4 + t * 3.0;
    const h  = r * 2.9;
    const tipY = cy - h;
    const op = t < 0.07 ? t / 0.07 : t > 0.87 ? (1 - t) / 0.13 : 1;
    const cx = DRIP_L;
    return {
      d: `M ${cx},${tipY} ` +
         `C ${cx - r * 0.38},${tipY + h * 0.36} ${cx - r},${cy - r * 0.38} ${cx - r},${cy} ` +
         `C ${cx - r},${cy + r} ${cx + r},${cy + r} ${cx + r},${cy} ` +
         `C ${cx + r},${cy - r * 0.38} ${cx + r * 0.38},${tipY + h * 0.36} ${cx},${tipY} Z`,
      opacity: op,
    };
  });
  const drip1HlProps = useAnimatedProps(() => {
    "worklet";
    const cy = drip1Cy.value;
    const t  = (cy - DRIP_START) / (DRIP_END - DRIP_START);
    const r  = 3.4 + t * 3.0;
    const op = t < 0.07 ? (t / 0.07) * 0.7 : t > 0.87 ? ((1 - t) / 0.13) * 0.7 : 0.7;
    return { cx: DRIP_L - r * 0.28, cy: cy - r * 0.44, rx: r * 0.44, ry: r * 0.3, opacity: op };
  });

  const drip2BodyProps = useAnimatedProps(() => {
    "worklet";
    const cy = drip2Cy.value;
    const t  = (cy - DRIP_START) / (DRIP_END - DRIP_START);
    const r  = 3.0 + t * 2.6;
    const h  = r * 2.9;
    const tipY = cy - h;
    const op = t < 0.07 ? t / 0.07 : t > 0.87 ? (1 - t) / 0.13 : 1;
    const cx = DRIP_R;
    return {
      d: `M ${cx},${tipY} ` +
         `C ${cx - r * 0.38},${tipY + h * 0.36} ${cx - r},${cy - r * 0.38} ${cx - r},${cy} ` +
         `C ${cx - r},${cy + r} ${cx + r},${cy + r} ${cx + r},${cy} ` +
         `C ${cx + r},${cy - r * 0.38} ${cx + r * 0.38},${tipY + h * 0.36} ${cx},${tipY} Z`,
      opacity: op,
    };
  });
  const drip2HlProps = useAnimatedProps(() => {
    "worklet";
    const cy = drip2Cy.value;
    const t  = (cy - DRIP_START) / (DRIP_END - DRIP_START);
    const r  = 3.0 + t * 2.6;
    const op = t < 0.07 ? (t / 0.07) * 0.7 : t > 0.87 ? ((1 - t) / 0.13) * 0.7 : 0.7;
    return { cx: DRIP_R - r * 0.28, cy: cy - r * 0.44, rx: r * 0.44, ry: r * 0.3, opacity: op };
  });

  // ── Ground coffee spill (when over goal) ────────────────────────────────
  const spillR = useSharedValue(0);
  useEffect(() => {
    if (isOver) {
      spillR.value = withRepeat(
        withSequence(
          withTiming(18, { duration: 900, easing: Easing.out(Easing.quad) }),
          withTiming(13, { duration: 700, easing: Easing.inOut(Easing.sin) })
        ), -1, true
      );
    } else {
      spillR.value = withTiming(0, { duration: 400 });
    }
  }, [isOver]);

  // Two overlapping puddles (left + right drip landing)
  const spill1Props = useAnimatedProps(() => ({
    rx: spillR.value * 1.4,
    ry: spillR.value * 0.42,
    opacity: spillR.value > 0 ? 0.55 : 0,
  }));
  const spill2Props = useAnimatedProps(() => ({
    rx: spillR.value * 1.1,
    ry: spillR.value * 0.36,
    opacity: spillR.value > 0 ? 0.42 : 0,
  }));

  // ─── Tear path ────────────────────────────────────────────────────────────
  const tear = (ex: number) =>
    `M ${ex},${EYE_Y + 10} ` +
    `C ${ex - 3},${EYE_Y + 17} ${ex - 3.5},${EYE_Y + 21} ${ex},${EYE_Y + 23} ` +
    `C ${ex + 3.5},${EYE_Y + 21} ${ex + 3},${EYE_Y + 17} ${ex},${EYE_Y + 10} Z`;

  // ─── Colors ───────────────────────────────────────────────────────────────
  const strokeColor  = isOver ? colors.destructive : "#7A5030";
  const eyeColor     = isOver ? colors.destructive : "#2C1005";
  const mouthColor   = isOver ? colors.destructive : "#2C1005";
  const liquidColor  = "#2A0F04";
  const interiorBg   = "#F4E8D3";
  // Handle: warm caramel/terracotta
  const handleBase   = isOver ? "#A03020" : "#B87840";
  const handleMid    = isOver ? "#D87060" : "#E8C898";

  return (
    <View style={{ width: SVG_W, height: SVG_H }}>
      <Svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`}>
        <Defs>
          <ClipPath id="cupClip"><Path d={CUP_CLIP} /></ClipPath>

          <SvgLinearGradient id="cupGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"    stopColor="#FFFFFF" stopOpacity="1" />
            <Stop offset="0.32" stopColor="#FEFAF5" stopOpacity="1" />
            <Stop offset="1"    stopColor="#EDD9BC" stopOpacity="1" />
          </SvgLinearGradient>

          <SvgLinearGradient id="sheenGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0"    stopColor="#FFFFFF" stopOpacity="0.32" />
            <Stop offset="0.22" stopColor="#FFFFFF" stopOpacity="0"   />
          </SvgLinearGradient>

          <SvgLinearGradient id="liqGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"    stopColor="#5C2006" stopOpacity="0.65" />
            <Stop offset="0.12" stopColor={liquidColor} stopOpacity="1" />
            <Stop offset="1"    stopColor={liquidColor} stopOpacity="1" />
          </SvgLinearGradient>

          <SvgLinearGradient id="dropGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"   stopColor="#7A3010" stopOpacity="1" />
            <Stop offset="0.4" stopColor="#2A0F04" stopOpacity="1" />
            <Stop offset="1"   stopColor="#160700" stopOpacity="1" />
          </SvgLinearGradient>
        </Defs>

        {/* ── Soft ground shadow ──────────────────────────────────────── */}
        <Ellipse
          cx={CX}
          cy={BOT_Y + 40}
          rx={72} ry={9}
          fill="#000000"
          opacity={0.09}
        />
        <Ellipse
          cx={CX}
          cy={BOT_Y + 38}
          rx={56} ry={6}
          fill="#000000"
          opacity={0.07}
        />

        {/* ── Coffee spill puddles (over goal only) ───────────────────── */}
        {/* Left puddle — under left drip */}
        <AnimatedEllipse animatedProps={spill1Props}
          cx={DRIP_L + 14} cy={BOT_Y + 36} fill={liquidColor} />
        {/* Right puddle — under right drip, slightly smaller */}
        <AnimatedEllipse animatedProps={spill2Props}
          cx={DRIP_R - 10} cy={BOT_Y + 36} fill={liquidColor} />

        {/* ── Teardrop drips ──────────────────────────────────────────── */}
        <AnimatedPath    animatedProps={drip1BodyProps} fill="url(#dropGrad)" />
        <AnimatedEllipse animatedProps={drip1HlProps}   fill="#FFFFFF" />
        <AnimatedPath    animatedProps={drip2BodyProps} fill="url(#dropGrad)" />
        <AnimatedEllipse animatedProps={drip2HlProps}   fill="#FFFFFF" />

        {/* ══ HANDLE — three layered strokes, drawn BEFORE the cup body ══
            Layer 1: dark shadow/base (widest)
            Layer 2: warm caramel body
            Layer 3: cream highlight down the centre
            Layer 4: short bright specular at the top bend                */}
        {/* 1 — shadow (dark, wider, offset slightly right+down) */}
        <Path
          d={`M ${HX},${HT} C ${HOUT + 4},${HT + 2} ${HOUT + 4},${HB - 2} ${HX},${HB}`}
          fill="none" stroke="#4A1F08" strokeWidth={15}
          strokeLinecap="round" opacity={0.28}
        />
        {/* 2 — caramel body */}
        <Path
          d={`M ${HX},${HT} C ${HOUT},${HT} ${HOUT},${HB} ${HX},${HB}`}
          fill="none" stroke={handleBase} strokeWidth={12}
          strokeLinecap="round"
        />
        {/* 3 — cream centre stripe (gives cylindrical roundness) */}
        <Path
          d={`M ${HX},${HT + 2} C ${HOUT - 5},${HT + 2} ${HOUT - 5},${HB - 2} ${HX},${HB - 2}`}
          fill="none" stroke={handleMid} strokeWidth={5}
          strokeLinecap="round" opacity={0.85}
        />
        {/* 4 — bright specular: top outer arc of the handle */}
        <Path
          d={`M ${HX},${HT + 1} C ${HX + 24},${HT - 4} ${HX + 42},${HT + 10} ${HOUT - 2},${HT + 26}`}
          fill="none" stroke="#FFFFFF" strokeWidth={2}
          strokeLinecap="round" opacity={0.55}
        />

        {/* ── Cup body ────────────────────────────────────────────────── */}
        <Path d={CUP_BODY} fill="url(#cupGrad)" />

        {/* ── Interior ────────────────────────────────────────────────── */}
        <G clipPath="url(#cupClip)">
          <Path d={CUP_CLIP} fill={interiorBg} />
          <AnimatedPath animatedProps={liquidProps} fill="url(#liqGrad)" opacity={0.96} />
        </G>

        {/* ── Left sheen + outline ─────────────────────────────────────── */}
        <Path d={CUP_BODY} fill="url(#sheenGrad)" />
        <Path d={CUP_BODY} fill="none" stroke={strokeColor} strokeWidth={1.8} opacity={0.45} />

        {/* ── Rim ─────────────────────────────────────────────────────── */}
        <Ellipse cx={CX} cy={RIM_Y}     rx={54} ry={10}  fill={isOver ? colors.destructive : colors.primary} opacity={0.24} />
        <Ellipse cx={CX} cy={RIM_Y}     rx={50} ry={8}   fill="#FFFFFF"  opacity={0.55} />
        <Ellipse cx={CX} cy={RIM_Y}     rx={45} ry={5.5} fill={isEmpty ? interiorBg : liquidColor} opacity={0.82} />
        <Ellipse cx={CX} cy={RIM_Y - 1} rx={40} ry={3}   fill="#FFFFFF"  opacity={isEmpty ? 0.55 : 0.08} />

        {/* ── Eyebrows ─────────────────────────────────────────────────── */}
        {([EYE_L, EYE_R] as const).map((ex, i) => {
          const flip = i === 1 ? -1 : 1;
          const d = isOver
            ? `M ${ex - 10 * flip},${EYE_Y - 14} Q ${ex},${EYE_Y - 7} ${ex + 10 * flip},${EYE_Y - 13}`
            : `M ${ex - 10},${EYE_Y - 12} Q ${ex},${EYE_Y - 18} ${ex + 10},${EYE_Y - 12}`;
          return (
            <G key={i}>
              <Path d={d} stroke="#FFFFFF"  strokeWidth={5.5} fill="none" strokeLinecap="round" opacity={0.75} />
              <Path d={d} stroke={eyeColor} strokeWidth={2.2} fill="none" strokeLinecap="round" opacity={0.85} />
            </G>
          );
        })}

        {/* ── Eyes ─────────────────────────────────────────────────────── */}
        <Circle cx={EYE_L} cy={EYE_Y} r={9.5}  fill="#FFFFFF" opacity={0.93} />
        <AnimatedEllipse animatedProps={eyeLProps} cx={EYE_L} cy={EYE_Y} rx={5.5} fill={eyeColor} />
        <Circle cx={EYE_L + 3.5} cy={EYE_Y - 3.5} r={2.2} fill="#FFFFFF" opacity={0.95} />

        <Circle cx={EYE_R} cy={EYE_Y} r={9.5}  fill="#FFFFFF" opacity={0.93} />
        <AnimatedEllipse animatedProps={eyeRProps} cx={EYE_R} cy={EYE_Y} rx={5.5} fill={eyeColor} />
        <Circle cx={EYE_R + 3.5} cy={EYE_Y - 3.5} r={2.2} fill="#FFFFFF" opacity={0.95} />

        {/* ── Blue tears (over goal only) ───────────────────────────────── */}
        {isOver && (
          <>
            <Path d={tear(EYE_L + 1)} fill="#6AAAD4" opacity={0.88} />
            <Path d={tear(EYE_R - 1)} fill="#6AAAD4" opacity={0.88} />
          </>
        )}

        {/* ── Rosy cheeks ──────────────────────────────────────────────── */}
        <AnimatedEllipse animatedProps={cheekProps}
          cx={EYE_L - 16} cy={EYE_Y + 11} rx={10} ry={6} fill="#E8836A" />
        <AnimatedEllipse animatedProps={cheekProps}
          cx={EYE_R + 16} cy={EYE_Y + 11} rx={10} ry={6} fill="#E8836A" />

        {/* ── Mouth ────────────────────────────────────────────────────── */}
        <AnimatedPath animatedProps={mouthHaloProps}
          stroke="#FFFFFF" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.85} />
        <AnimatedPath animatedProps={mouthLineProps}
          stroke={mouthColor} strokeWidth={2.8} fill="none" strokeLinecap="round" opacity={0.9} />
      </Svg>
    </View>
  );
}
