import { CoffeeEntry, DailyLog, AllTimeStats, DrinkType } from "@/src/types";
import { getDrinkPreset } from "@/src/data/drinkPresets";
import { getTodayString, getLastNDates, formatDate } from "./dateUtils";

export function computeStreak(
  allLogs: DailyLog[],
  dailyGoal: number
): { current: number; longest: number } {
  const logMap = new Map(allLogs.map((l) => [l.date, l]));
  const today = getTodayString();

  let current = 0;
  let longest = 0;
  let streak = 0;

  const allDates = allLogs.map((l) => l.date).sort().reverse();
  if (allDates.length === 0) return { current: 0, longest: 0 };

  let checkDate = new Date();

  for (let i = 0; i < 365; i++) {
    const dateStr = formatDate(checkDate);
    const log = logMap.get(dateStr);
    const count = log?.entries.length ?? 0;

    if (count > 0) {
      streak++;
      if (i === 0 || (i === 1 && !logMap.has(today))) {
      }
      longest = Math.max(longest, streak);
    } else {
      if (i === 0) {
        streak = 0;
      } else {
        break;
      }
    }
    checkDate.setDate(checkDate.getDate() - 1);
  }

  current = streak;

  let longestRun = 0;
  let runLen = 0;
  for (const log of allLogs.sort((a, b) => a.date.localeCompare(b.date))) {
    if (log.entries.length > 0) {
      runLen++;
      longestRun = Math.max(longestRun, runLen);
    } else {
      runLen = 0;
    }
  }

  return { current, longest: longestRun };
}

export function computeAllTimeStats(
  allLogs: DailyLog[],
  dailyGoal: number
): AllTimeStats {
  const activeLogs = allLogs.filter((l) => l.entries.length > 0);
  const totalEntries = activeLogs.reduce(
    (sum, l) => sum + l.entries.length,
    0
  );
  const totalDays = activeLogs.length;
  const averagePerDay = totalDays > 0 ? totalEntries / totalDays : 0;

  const goalHitDays = activeLogs.filter(
    (l) => l.entries.length >= dailyGoal
  ).length;
  const goalHitRate = totalDays > 0 ? goalHitDays / totalDays : 0;

  const totalCaffeine = activeLogs.reduce(
    (sum, l) => sum + l.entries.reduce((s, e) => s + e.caffeinemg, 0),
    0
  );

  const drinkCounts = new Map<DrinkType, number>();
  for (const log of activeLogs) {
    for (const entry of log.entries) {
      drinkCounts.set(
        entry.drinkType,
        (drinkCounts.get(entry.drinkType) ?? 0) + 1
      );
    }
  }

  let mostConsumedDrink: DrinkType | null = null;
  let maxCount = 0;
  drinkCounts.forEach((count, type) => {
    if (count > maxCount) {
      maxCount = count;
      mostConsumedDrink = type;
    }
  });

  const streakData = computeStreak(allLogs, dailyGoal);

  return {
    totalEntries,
    totalDays,
    currentStreak: streakData.current,
    longestStreak: streakData.longest,
    averagePerDay,
    goalHitRate,
    totalCaffeine,
    mostConsumedDrink,
  };
}

export function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export function getTotalCaffeineForEntries(entries: CoffeeEntry[]): number {
  return entries.reduce((sum, e) => sum + e.caffeinemg, 0);
}

export function getProgressPercent(
  entries: CoffeeEntry[],
  dailyGoal: number
): number {
  if (dailyGoal === 0) return 0;
  return Math.min(1, entries.length / dailyGoal);
}
