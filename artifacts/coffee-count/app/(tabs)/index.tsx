import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/src/context/AppContext";
import { CoffeeButton } from "@/src/components/CoffeeButton";
import { ProgressRing } from "@/src/components/ProgressRing";
import { DrinkChip } from "@/src/components/DrinkChip";
import { DRINK_PRESETS } from "@/src/data/drinkPresets";
import { getDrinkLabel } from "@/src/data/drinkPresets";
import { spacing, fontSize, shadow } from "@/src/theme/tokens";
import { DrinkPreset, DrinkType } from "@/src/types";
import { getProgressPercent, getTotalCaffeineForEntries } from "@/src/utils/statsUtils";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, todayLog, logDrink, undoLastEntry, lastAddedEntry, isLoaded } = useApp();

  const [selectedDrink, setSelectedDrink] = useState<DrinkType>(
    settings.favoriteDrinks[0] ?? "espresso"
  );
  const [showUndo, setShowUndo] = useState(false);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const favPresets = DRINK_PRESETS.filter((p) =>
    settings.favoriteDrinks.includes(p.id)
  );

  const progress = getProgressPercent(todayLog.entries, settings.dailyGoal);
  const totalCaffeine = getTotalCaffeineForEntries(todayLog.entries);
  const todayCount = todayLog.entries.length;
  const goalMet = todayCount >= settings.dailyGoal;

  useEffect(() => {
    if (lastAddedEntry) {
      setShowUndo(true);
      if (undoTimer.current) clearTimeout(undoTimer.current);
      undoTimer.current = setTimeout(() => setShowUndo(false), 4000);
    }
  }, [lastAddedEntry]);

  const handleLog = () => {
    logDrink(selectedDrink);
  };

  const handleUndo = () => {
    setShowUndo(false);
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoLastEntry();
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  if (!isLoaded) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topPadding + spacing.lg, paddingBottom: bottomPadding + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            {greeting()}
          </Text>
          <Text style={[styles.title, { color: colors.foreground }]}>
            {goalMet ? "Goal reached!" : "How's the coffee?"}
          </Text>
        </View>

        <View style={styles.ringSection}>
          <View
            style={[
              styles.ringCard,
              {
                backgroundColor: colors.card,
                ...shadow.md,
              },
            ]}
          >
            <ProgressRing
              progress={progress}
              size={160}
              current={todayCount}
              goal={settings.dailyGoal}
            />
            <View style={styles.ringStats}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.foreground }]}>
                  {totalCaffeine}
                </Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
                  mg caffeine
                </Text>
              </View>
              <View
                style={[styles.statDivider, { backgroundColor: colors.border }]}
              />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.foreground }]}>
                  {settings.dailyGoal}
                </Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
                  daily goal
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.drinksSection}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            QUICK LOG
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {favPresets.map((preset) => (
              <DrinkChip
                key={preset.id}
                preset={preset}
                selected={selectedDrink === preset.id}
                onPress={(p) => setSelectedDrink(p.id)}
              />
            ))}
          </ScrollView>
        </View>

        {todayLog.entries.length > 0 && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.historySection}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
              TODAY
            </Text>
            <View
              style={[
                styles.historyCard,
                { backgroundColor: colors.card, ...shadow.sm },
              ]}
            >
              {todayLog.entries
                .slice()
                .reverse()
                .slice(0, 5)
                .map((entry, idx) => (
                  <View
                    key={entry.id}
                    style={[
                      styles.entryRow,
                      {
                        borderBottomColor: colors.border,
                        borderBottomWidth:
                          idx < Math.min(todayLog.entries.length, 5) - 1
                            ? StyleSheet.hairlineWidth
                            : 0,
                      },
                    ]}
                  >
                    <View
                      style={[styles.entryDot, { backgroundColor: colors.caramel }]}
                    />
                    <Text
                      style={[styles.entryName, { color: colors.foreground }]}
                    >
                      {entry.customLabel ?? getDrinkLabel(entry.drinkType)}
                    </Text>
                    <Text
                      style={[styles.entryCaffeine, { color: colors.mutedForeground }]}
                    >
                      {entry.caffeinemg}mg
                    </Text>
                  </View>
                ))}
              {todayLog.entries.length > 5 && (
                <Text style={[styles.moreText, { color: colors.mutedForeground }]}>
                  +{todayLog.entries.length - 5} more
                </Text>
              )}
            </View>
          </Animated.View>
        )}
      </ScrollView>

      <View
        style={[
          styles.buttonArea,
          { paddingBottom: bottomPadding + 90, backgroundColor: "transparent" },
        ]}
      >
        {showUndo && lastAddedEntry && (
          <Animated.View
            entering={FadeIn.duration(200)}
            exiting={FadeOut.duration(200)}
            style={[
              styles.undoBanner,
              { backgroundColor: colors.espresso, ...shadow.md },
            ]}
          >
            <Text style={[styles.undoText, { color: colors.cream }]}>
              Logged {getDrinkLabel(lastAddedEntry.drinkType)}
            </Text>
            <TouchableOpacity onPress={handleUndo} style={styles.undoBtn}>
              <Text style={[styles.undoBtnText, { color: colors.caramel }]}>
                Undo
              </Text>
            </TouchableOpacity>
          </Animated.View>
        )}
        <CoffeeButton onPress={handleLog} size={80} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
    gap: spacing.xl,
  },
  header: {
    gap: spacing.xs,
  },
  greeting: {
    fontSize: fontSize.sm,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  title: {
    fontSize: fontSize["2xl"],
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.8,
  },
  ringSection: {
    alignItems: "center",
  },
  ringCard: {
    width: "100%",
    borderRadius: 24,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.xl,
  },
  ringStats: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xl,
  },
  statItem: {
    alignItems: "center",
    gap: spacing.xs,
  },
  statValue: {
    fontSize: fontSize.xl,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_400Regular",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  statDivider: {
    width: 1,
    height: 32,
  },
  drinksSection: {
    gap: spacing.sm,
  },
  sectionLabel: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    paddingHorizontal: spacing.xs,
  },
  chipsRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  historySection: {
    gap: spacing.sm,
  },
  historyCard: {
    borderRadius: 16,
    overflow: "hidden",
  },
  entryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    gap: spacing.md,
  },
  entryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  entryName: {
    flex: 1,
    fontSize: fontSize.base,
    fontFamily: "Inter_500Medium",
  },
  entryCaffeine: {
    fontSize: fontSize.sm,
    fontFamily: "Inter_400Regular",
  },
  moreText: {
    textAlign: "center",
    fontSize: fontSize.sm,
    fontFamily: "Inter_400Regular",
    paddingVertical: spacing.md,
  },
  buttonArea: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    gap: spacing.sm,
  },
  undoBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderRadius: 100,
    marginHorizontal: spacing.base,
    width: Dimensions.get("window").width - spacing.base * 2,
  },
  undoText: {
    fontSize: fontSize.sm,
    fontFamily: "Inter_500Medium",
  },
  undoBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  undoBtnText: {
    fontSize: fontSize.sm,
    fontFamily: "Inter_700Bold",
  },
});
