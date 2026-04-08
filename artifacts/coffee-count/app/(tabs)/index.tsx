import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Dimensions,
  Alert,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/src/context/AppContext";
import { CoffeeButton } from "@/src/components/CoffeeButton";
import { AnimatedCoffeeCup } from "@/src/components/AnimatedCoffeeCup";
import { DrinkChip } from "@/src/components/DrinkChip";
import { DRINK_PRESETS, getDrinkLabel } from "@/src/data/drinkPresets";
import { spacing, fontSize, shadow } from "@/src/theme/tokens";
import { DrinkType } from "@/src/types";
import { getTotalCaffeineForEntries } from "@/src/utils/statsUtils";
import { getTodayString } from "@/src/utils/dateUtils";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, todayLog, logDrink, undoLastEntry, deleteEntry, lastAddedEntry, isLoaded } = useApp();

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

  const totalCaffeine = getTotalCaffeineForEntries(todayLog.entries);
  const todayCount = todayLog.entries.length;
  const goalMet = todayCount >= settings.dailyGoal;
  const isOver = todayCount > settings.dailyGoal;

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

  const handleDeleteEntry = (entryId: string) => {
    const today = getTodayString();
    if (Platform.OS === "web") {
      deleteEntry(today, entryId);
      return;
    }
    Alert.alert(
      "Remove entry",
      "Remove this cup from today's log?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => deleteEntry(today, entryId),
        },
      ]
    );
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const subtitle = () => {
    if (goalMet) return "You've hit your goal today";
    return "How's the coffee?";
  };

  if (!isLoaded) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topPadding + spacing.lg, paddingBottom: bottomPadding + 220 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            {greeting()}
          </Text>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: colors.foreground }]}>
              {subtitle()}
            </Text>
            {goalMet && (
              <View style={[styles.goalBadge, { backgroundColor: colors.caramel }]}>
                <Ionicons name="checkmark" size={12} color="#fff" />
              </View>
            )}
          </View>
        </View>

        <View style={styles.ringSection}>
          <View
            style={[
              styles.ringCard,
              { backgroundColor: colors.card, ...shadow.md },
            ]}
          >
            <AnimatedCoffeeCup current={todayCount} goal={settings.dailyGoal} />

            {/* Mood message */}
            <View style={styles.moodRow}>
              <Text
                style={[
                  styles.moodText,
                  {
                    color: isOver ? colors.destructive : goalMet ? colors.caramel : colors.foreground,
                  },
                ]}
              >
                {isOver
                  ? `${todayCount - settings.dailyGoal} over your goal — take it easy`
                  : goalMet
                  ? "Goal reached, enjoy every sip"
                  : todayCount === 0
                  ? "Your first cup is waiting"
                  : `${settings.dailyGoal - todayCount} more to reach your goal`}
              </Text>
            </View>

            <View style={styles.ringStats}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.foreground }]}>
                  {totalCaffeine}
                </Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
                  mg caffeine
                </Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.foreground }]}>
                  {todayCount} / {settings.dailyGoal}
                </Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
                  cups today
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.drinksSection}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            QUICK LOG
          </Text>
          {/* Negative margin trick so chips bleed to screen edges but still scroll */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
            style={styles.chipsScroll}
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
              style={[styles.historyCard, { backgroundColor: colors.card, ...shadow.sm }]}
            >
              {todayLog.entries
                .slice()
                .reverse()
                .slice(0, 5)
                .map((entry, idx, arr) => (
                  <View
                    key={entry.id}
                    style={[
                      styles.entryRow,
                      {
                        borderBottomColor: colors.border,
                        borderBottomWidth: idx < arr.length - 1 ? StyleSheet.hairlineWidth : 0,
                      },
                    ]}
                  >
                    <View style={[styles.entryDot, { backgroundColor: colors.caramel }]} />
                    <View style={styles.entryInfo}>
                      <Text style={[styles.entryName, { color: colors.foreground }]}>
                        {entry.customLabel ?? getDrinkLabel(entry.drinkType)}
                      </Text>
                      <Text style={[styles.entryCaffeine, { color: colors.mutedForeground }]}>
                        {entry.caffeinemg}mg
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDeleteEntry(entry.id)}
                      style={styles.deleteBtn}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Ionicons name="close-circle-outline" size={20} color={colors.mutedForeground} />
                    </TouchableOpacity>
                  </View>
                ))}
              {todayLog.entries.length > 5 && (
                <Text style={[styles.moreText, { color: colors.mutedForeground }]}>
                  +{todayLog.entries.length - 5} more in History
                </Text>
              )}
            </View>
          </Animated.View>
        )}
      </ScrollView>

      {/* Floating add button with hint — box-none so the transparent area doesn't block scroll touches */}
      <View
        style={[
          styles.buttonArea,
          { paddingBottom: bottomPadding + 90 },
        ]}
        pointerEvents="box-none"
      >
        {showUndo && lastAddedEntry ? (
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
        ) : (
          <Animated.View
            entering={FadeIn.duration(300)}
            style={[styles.hintBadge, { backgroundColor: colors.espresso, ...shadow.sm }]}
          >
            <Ionicons name="add" size={13} color={colors.cream} />
            <Text style={[styles.hintText, { color: colors.cream }]}>
              Tap to log {getDrinkLabel(selectedDrink).toLowerCase()}
            </Text>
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
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  title: {
    fontSize: fontSize["2xl"],
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.8,
  },
  goalBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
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
  moodRow: {
    alignItems: "center",
    paddingHorizontal: spacing.sm,
  },
  moodText: {
    fontSize: fontSize.sm,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
    lineHeight: 20,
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
  chipsScroll: {
    marginHorizontal: -spacing.base,
  },
  chipsRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.base,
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
    flexShrink: 0,
  },
  entryInfo: {
    flex: 1,
  },
  entryName: {
    fontSize: fontSize.base,
    fontFamily: "Inter_500Medium",
  },
  entryCaffeine: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  deleteBtn: {
    padding: spacing.xs,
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
  hintBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: 100,
  },
  hintText: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.2,
  },
  undoBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderRadius: 100,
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
