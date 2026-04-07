import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/src/context/AppContext";
import { StatCard } from "@/src/components/StatCard";
import { spacing, fontSize, shadow } from "@/src/theme/tokens";
import { computeAllTimeStats } from "@/src/utils/statsUtils";
import { getLastNDates, formatDayLabel } from "@/src/utils/dateUtils";
import { getDrinkLabel } from "@/src/data/drinkPresets";

const BAR_MAX_HEIGHT = 100;

function WeeklyBar({
  count,
  maxCount,
  label,
  isToday,
  caffeine,
}: {
  count: number;
  maxCount: number;
  label: string;
  isToday: boolean;
  caffeine: number;
}) {
  const colors = useColors();
  const height = maxCount > 0 ? Math.max((count / maxCount) * BAR_MAX_HEIGHT, count > 0 ? 6 : 0) : 0;

  return (
    <View style={styles.barItem}>
      <Text style={[styles.barValue, { color: count > 0 ? colors.foreground : colors.mutedForeground }]}>
        {count > 0 ? count : ""}
      </Text>
      <View style={[styles.barTrack, { backgroundColor: colors.muted }]}>
        <View
          style={[
            styles.barFill,
            {
              height,
              backgroundColor: isToday ? colors.caramel : colors.primary,
              borderRadius: 6,
            },
          ]}
        />
      </View>
      <Text
        style={[
          styles.barLabel,
          {
            color: isToday ? colors.caramel : colors.mutedForeground,
            fontFamily: isToday ? "Inter_600SemiBold" : "Inter_400Regular",
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export default function ProgressScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, todayLog, allLogs, isLoaded } = useApp();

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const last7Days = getLastNDates(7);
  const today = last7Days[last7Days.length - 1];

  const logMap = useMemo(() => {
    const m = new Map<string, { count: number; caffeine: number }>();
    for (const log of allLogs) {
      m.set(log.date, {
        count: log.entries.length,
        caffeine: log.entries.reduce((s, e) => s + e.caffeinemg, 0),
      });
    }
    if (todayLog.entries.length > 0) {
      m.set(todayLog.date, {
        count: todayLog.entries.length,
        caffeine: todayLog.entries.reduce((s, e) => s + e.caffeinemg, 0),
      });
    }
    return m;
  }, [allLogs, todayLog]);

  const weekData = last7Days.map((d) => ({
    date: d,
    count: logMap.get(d)?.count ?? 0,
    caffeine: logMap.get(d)?.caffeine ?? 0,
    label: formatDayLabel(d),
    isToday: d === today,
  }));

  const maxCount = Math.max(...weekData.map((d) => d.count), settings.dailyGoal, 1);

  const stats = useMemo(() => {
    const allWithToday = [...allLogs];
    if (todayLog.entries.length > 0 && !allLogs.find((l) => l.date === todayLog.date)) {
      allWithToday.push(todayLog);
    }
    return computeAllTimeStats(allWithToday, settings.dailyGoal);
  }, [allLogs, todayLog, settings.dailyGoal]);

  const weeklyAvg =
    weekData.filter((d) => d.count > 0).length > 0
      ? (weekData.reduce((s, d) => s + d.count, 0) / 7).toFixed(1)
      : "0";

  const goalHitThisWeek = weekData.filter(
    (d) => d.count >= settings.dailyGoal
  ).length;

  if (!isLoaded) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: topPadding + spacing.lg,
            paddingBottom: bottomPadding + 100,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.foreground }]}>
            Progress
          </Text>
        </View>

        <Animated.View entering={FadeInDown.duration(300).delay(50)}>
          <View
            style={[styles.chartCard, { backgroundColor: colors.card, ...shadow.md }]}
          >
            <Text style={[styles.chartTitle, { color: colors.foreground }]}>
              This week
            </Text>
            <View style={styles.goalLine}>
              {Array.from({ length: 7 }).map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.goalDash,
                    {
                      backgroundColor: colors.caramel,
                      bottom: maxCount > 0 ? (settings.dailyGoal / maxCount) * BAR_MAX_HEIGHT : 0,
                      opacity: 0.3,
                    },
                  ]}
                />
              ))}
            </View>
            <View style={styles.barsRow}>
              {weekData.map((d) => (
                <WeeklyBar
                  key={d.date}
                  count={d.count}
                  maxCount={maxCount}
                  label={d.label}
                  isToday={d.isToday}
                  caffeine={d.caffeine}
                />
              ))}
            </View>
            <View style={[styles.chartDivider, { backgroundColor: colors.border }]} />
            <View style={styles.chartLegend}>
              <View style={[styles.legendDot, { backgroundColor: colors.caramel }]} />
              <Text style={[styles.legendText, { color: colors.mutedForeground }]}>
                Today
              </Text>
              <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
              <Text style={[styles.legendText, { color: colors.mutedForeground }]}>
                Previous days
              </Text>
              <View
                style={[
                  styles.legendDash,
                  { backgroundColor: colors.caramel, opacity: 0.5 },
                ]}
              />
              <Text style={[styles.legendText, { color: colors.mutedForeground }]}>
                Goal
              </Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(300).delay(100)}
          style={styles.statsSection}
        >
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            THIS WEEK
          </Text>
          <View style={styles.statsGrid}>
            <StatCard
              label="Daily Avg"
              value={weeklyAvg}
              subtitle="cups/day"
            />
            <StatCard
              label="Goal Hit"
              value={`${goalHitThisWeek}/7`}
              subtitle="days"
              accent={goalHitThisWeek >= 5}
            />
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(300).delay(150)}
          style={styles.statsSection}
        >
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            ALL TIME
          </Text>
          <View style={styles.statsGrid}>
            <StatCard
              label="Streak"
              value={`${stats.currentStreak}d`}
              subtitle="current"
              accent={stats.currentStreak >= 7}
            />
            <StatCard
              label="Best Streak"
              value={`${stats.longestStreak}d`}
              subtitle="longest"
            />
          </View>
          <View style={styles.statsGrid}>
            <StatCard
              label="Total Cups"
              value={stats.totalEntries}
              subtitle={`over ${stats.totalDays} days`}
            />
            <StatCard
              label="Avg / Day"
              value={stats.averagePerDay.toFixed(1)}
              subtitle="cups"
            />
          </View>
          <View style={styles.statsGrid}>
            <StatCard
              label="Goal Rate"
              value={`${Math.round(stats.goalHitRate * 100)}%`}
              subtitle="days on goal"
            />
            <StatCard
              label="Caffeine"
              value={`${(stats.totalCaffeine / 1000).toFixed(1)}g`}
              subtitle="total ingested"
            />
          </View>
          {stats.mostConsumedDrink && (
            <View
              style={[
                styles.favoriteCard,
                { backgroundColor: colors.card, ...shadow.sm },
              ]}
            >
              <Text style={[styles.favoriteLabel, { color: colors.mutedForeground }]}>
                FAVORITE DRINK
              </Text>
              <Text style={[styles.favoriteName, { color: colors.foreground }]}>
                {getDrinkLabel(stats.mostConsumedDrink)}
              </Text>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: spacing.base,
    gap: spacing.lg,
  },
  titleRow: {
    paddingTop: spacing.xs,
  },
  title: {
    fontSize: fontSize["2xl"],
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.8,
  },
  chartCard: {
    borderRadius: 24,
    padding: spacing.xl,
    gap: spacing.base,
    position: "relative",
    overflow: "hidden",
  },
  chartTitle: {
    fontSize: fontSize.base,
    fontFamily: "Inter_600SemiBold",
  },
  goalLine: {
    position: "absolute",
    left: spacing.xl,
    right: spacing.xl,
    flexDirection: "row",
    gap: 0,
    top: 0,
    height: BAR_MAX_HEIGHT + 60,
  },
  goalDash: {
    flex: 1,
    height: 1.5,
    position: "absolute",
    left: 0,
    right: 0,
  },
  barsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.xs,
    height: BAR_MAX_HEIGHT + 44,
    marginTop: spacing.xs,
  },
  barItem: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xs,
    justifyContent: "flex-end",
  },
  barValue: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_600SemiBold",
  },
  barTrack: {
    width: "100%",
    height: BAR_MAX_HEIGHT,
    borderRadius: 6,
    justifyContent: "flex-end",
  },
  barFill: {
    width: "100%",
  },
  barLabel: {
    fontSize: fontSize.xs,
    textAlign: "center",
  },
  chartDivider: {
    height: StyleSheet.hairlineWidth,
  },
  chartLegend: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendDash: {
    width: 16,
    height: 2,
    borderRadius: 1,
  },
  legendText: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_400Regular",
  },
  statsSection: {
    gap: spacing.sm,
  },
  sectionLabel: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    paddingHorizontal: spacing.xs,
  },
  statsGrid: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  favoriteCard: {
    borderRadius: 16,
    padding: spacing.base,
    gap: spacing.xs,
  },
  favoriteLabel: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  favoriteName: {
    fontSize: fontSize.xl,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
});
