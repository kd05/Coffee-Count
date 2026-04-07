import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  TextInput,
} from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  FadeInDown,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/src/context/AppContext";
import { DrinkType } from "@/src/types";
import { DRINK_PRESETS } from "@/src/data/drinkPresets";
import { spacing, fontSize, shadow } from "@/src/theme/tokens";
import * as Haptics from "expo-haptics";

const STEPS = ["welcome", "goal", "drinks"] as const;
type Step = (typeof STEPS)[number];

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { updateSettings } = useApp();

  const [step, setStep] = useState<Step>("welcome");
  const [dailyGoal, setDailyGoal] = useState("3");
  const [selectedDrinks, setSelectedDrinks] = useState<DrinkType[]>([
    "espresso",
    "latte",
    "americano",
  ]);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const toggleDrink = (id: DrinkType) => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    setSelectedDrinks((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  };

  const handleNext = async () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step === "welcome") setStep("goal");
    else if (step === "goal") setStep("drinks");
    else {
      const goal = parseInt(dailyGoal, 10);
      await updateSettings({
        dailyGoal: isNaN(goal) || goal < 1 ? 3 : Math.min(goal, 10),
        favoriteDrinks: selectedDrinks.length > 0 ? selectedDrinks : ["espresso"],
        onboardingComplete: true,
      });
      router.replace("/(tabs)");
    }
  };

  const drinkPresets = DRINK_PRESETS.filter((p) => p.id !== "custom");

  return (
    <LinearGradient
      colors={[colors.espresso, colors.mocha, colors.primary]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.3, y: 1 }}
      style={[styles.container, { paddingTop: topPadding, paddingBottom: bottomPadding }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === "welcome" && (
          <Animated.View entering={FadeInDown.duration(400)} style={styles.stepContent}>
            <View style={styles.iconRow}>
              <View style={[styles.cupIcon, { borderColor: colors.cream, opacity: 0.9 }]}>
                <View style={[styles.steamLine, { borderColor: colors.cream }]} />
                <View style={[styles.steamLine, { borderColor: colors.cream, marginLeft: 8 }]} />
              </View>
            </View>
            <Text style={[styles.appName, { color: colors.cream }]}>
              Coffee Count
            </Text>
            <Text style={[styles.tagline, { color: colors.latte }]}>
              Your quiet daily ritual,{"\n"}tracked beautifully.
            </Text>
            <Text style={[styles.desc, { color: colors.foam }]}>
              Log every cup, track your intake, and build healthy coffee habits — all offline, always private.
            </Text>
          </Animated.View>
        )}

        {step === "goal" && (
          <Animated.View entering={FadeInDown.duration(400)} style={styles.stepContent}>
            <Text style={[styles.stepTitle, { color: colors.cream }]}>
              Daily goal
            </Text>
            <Text style={[styles.stepDesc, { color: colors.latte }]}>
              How many cups do you typically enjoy per day?
            </Text>
            <View style={styles.goalRow}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <TouchableOpacity
                  key={n}
                  style={[
                    styles.goalChip,
                    {
                      backgroundColor:
                        dailyGoal === String(n)
                          ? colors.caramel
                          : "rgba(255,255,255,0.12)",
                      borderColor:
                        dailyGoal === String(n)
                          ? colors.caramel
                          : "rgba(255,255,255,0.2)",
                    },
                  ]}
                  onPress={() => {
                    if (Platform.OS !== "web") Haptics.selectionAsync();
                    setDailyGoal(String(n));
                  }}
                >
                  <Text
                    style={[
                      styles.goalChipText,
                      {
                        color:
                          dailyGoal === String(n)
                            ? "#fff"
                            : "rgba(255,255,255,0.8)",
                      },
                    ]}
                  >
                    {n}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[styles.customLabel, { color: colors.latte }]}>
              Or enter a custom number
            </Text>
            <TextInput
              style={[
                styles.customInput,
                {
                  backgroundColor: "rgba(255,255,255,0.12)",
                  color: colors.cream,
                  borderColor: "rgba(255,255,255,0.2)",
                },
              ]}
              value={dailyGoal}
              onChangeText={setDailyGoal}
              keyboardType="number-pad"
              maxLength={2}
              placeholderTextColor="rgba(255,255,255,0.4)"
              placeholder="3"
              returnKeyType="done"
            />
          </Animated.View>
        )}

        {step === "drinks" && (
          <Animated.View entering={FadeInDown.duration(400)} style={styles.stepContent}>
            <Text style={[styles.stepTitle, { color: colors.cream }]}>
              Your favorites
            </Text>
            <Text style={[styles.stepDesc, { color: colors.latte }]}>
              Pick the drinks you enjoy most — we'll show them front and center.
            </Text>
            <View style={styles.drinkGrid}>
              {drinkPresets.map((preset) => {
                const selected = selectedDrinks.includes(preset.id);
                return (
                  <TouchableOpacity
                    key={preset.id}
                    style={[
                      styles.drinkOption,
                      {
                        backgroundColor: selected
                          ? colors.caramel
                          : "rgba(255,255,255,0.10)",
                        borderColor: selected
                          ? colors.caramel
                          : "rgba(255,255,255,0.18)",
                      },
                    ]}
                    onPress={() => toggleDrink(preset.id)}
                  >
                    <Text
                      style={[
                        styles.drinkOptionText,
                        {
                          color: selected ? "#fff" : "rgba(255,255,255,0.85)",
                        },
                      ]}
                    >
                      {preset.label}
                    </Text>
                    <Text
                      style={[
                        styles.drinkCaffeine,
                        {
                          color: selected
                            ? "rgba(255,255,255,0.75)"
                            : "rgba(255,255,255,0.45)",
                        },
                      ]}
                    >
                      {preset.caffeinemg}mg
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>
        )}

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: colors.caramel }]}
            onPress={handleNext}
          >
            <Text style={[styles.nextBtnText, { color: "#fff" }]}>
              {step === "drinks" ? "Let's go" : "Continue"}
            </Text>
          </TouchableOpacity>
          {step !== "welcome" && (
            <TouchableOpacity
              onPress={() =>
                setStep(step === "drinks" ? "goal" : "welcome")
              }
              style={styles.backBtn}
            >
              <Text style={[styles.backBtnText, { color: colors.latte }]}>
                Back
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing["2xl"],
    paddingTop: spacing["3xl"],
    paddingBottom: spacing["2xl"],
  },
  stepContent: {
    flex: 1,
    gap: spacing.base,
  },
  iconRow: {
    alignItems: "flex-start",
    marginBottom: spacing.sm,
  },
  cupIcon: {
    width: 60,
    height: 50,
    borderWidth: 3,
    borderRadius: 6,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    justifyContent: "flex-start",
    alignItems: "center",
    paddingTop: 4,
    flexDirection: "row",
    gap: 4,
  },
  steamLine: {
    width: 10,
    height: 18,
    borderLeftWidth: 2.5,
    borderRadius: 8,
    marginTop: -20,
  },
  appName: {
    fontSize: 40,
    fontFamily: "Inter_700Bold",
    letterSpacing: -1.5,
    marginTop: spacing.base,
  },
  tagline: {
    fontSize: fontSize.xl,
    fontFamily: "Inter_400Regular",
    lineHeight: 30,
    marginTop: spacing.sm,
  },
  desc: {
    fontSize: fontSize.base,
    fontFamily: "Inter_400Regular",
    lineHeight: 24,
    opacity: 0.85,
    marginTop: spacing.sm,
  },
  stepTitle: {
    fontSize: fontSize["3xl"],
    fontFamily: "Inter_700Bold",
    letterSpacing: -1,
  },
  stepDesc: {
    fontSize: fontSize.base,
    fontFamily: "Inter_400Regular",
    lineHeight: 24,
    marginBottom: spacing.sm,
  },
  goalRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  goalChip: {
    width: 60,
    height: 60,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  goalChipText: {
    fontSize: fontSize.xl,
    fontFamily: "Inter_600SemiBold",
  },
  customLabel: {
    fontSize: fontSize.sm,
    fontFamily: "Inter_400Regular",
    marginTop: spacing.base,
  },
  customInput: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: spacing.base,
    fontSize: fontSize.lg,
    fontFamily: "Inter_500Medium",
  },
  drinkGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  drinkOption: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderRadius: 100,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  drinkOptionText: {
    fontSize: fontSize.sm,
    fontFamily: "Inter_600SemiBold",
  },
  drinkCaffeine: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_400Regular",
  },
  bottomArea: {
    marginTop: spacing["3xl"],
    gap: spacing.md,
    paddingBottom: spacing.base,
  },
  nextBtn: {
    height: 56,
    borderRadius: 100,
    alignItems: "center",
    justifyContent: "center",
  },
  nextBtnText: {
    fontSize: fontSize.md,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
  },
  backBtn: {
    alignItems: "center",
    paddingVertical: spacing.sm,
  },
  backBtnText: {
    fontSize: fontSize.base,
    fontFamily: "Inter_400Regular",
  },
});
