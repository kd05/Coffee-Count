import AsyncStorage from "@react-native-async-storage/async-storage";
import { CoffeeEntry, DailyLog, UserSettings } from "@/src/types";

const KEYS = {
  SETTINGS: "@coffee_count_settings",
  LOGS_PREFIX: "@coffee_count_log_",
  ALL_DATES: "@coffee_count_dates",
};

const DEFAULT_SETTINGS: UserSettings = {
  dailyGoal: 3,
  favoriteDrinks: ["espresso", "latte", "americano"],
  notificationsEnabled: false,
  notificationHour: 9,
  notificationMinute: 0,
  onboardingComplete: false,
  customCaffeine: {},
};

export async function getSettings(): Promise<UserSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(
  settings: Partial<UserSettings>
): Promise<void> {
  const current = await getSettings();
  const updated = { ...current, ...settings };
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(updated));
}

export async function getLogForDate(date: string): Promise<DailyLog> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.LOGS_PREFIX + date);
    if (!raw) return { date, entries: [] };
    return JSON.parse(raw);
  } catch {
    return { date, entries: [] };
  }
}

export async function saveLogForDate(log: DailyLog): Promise<void> {
  await AsyncStorage.setItem(KEYS.LOGS_PREFIX + log.date, JSON.stringify(log));
  await _ensureDateRecorded(log.date);
}

export async function addEntry(
  date: string,
  entry: CoffeeEntry
): Promise<void> {
  const log = await getLogForDate(date);
  log.entries.push(entry);
  await saveLogForDate(log);
}

export async function removeEntry(
  date: string,
  entryId: string
): Promise<void> {
  const log = await getLogForDate(date);
  log.entries = log.entries.filter((e) => e.id !== entryId);
  await saveLogForDate(log);
}

export async function getAllDates(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.ALL_DATES);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function getLogsForRange(dates: string[]): Promise<DailyLog[]> {
  const logs = await Promise.all(dates.map((d) => getLogForDate(d)));
  return logs.filter((l) => l.entries.length > 0);
}

export async function resetAllData(): Promise<void> {
  const dates = await getAllDates();
  const keys = dates.map((d) => KEYS.LOGS_PREFIX + d);
  keys.push(KEYS.SETTINGS, KEYS.ALL_DATES);
  await AsyncStorage.multiRemove(keys);
}

async function _ensureDateRecorded(date: string): Promise<void> {
  const dates = await getAllDates();
  if (!dates.includes(date)) {
    dates.push(date);
    dates.sort();
    await AsyncStorage.setItem(KEYS.ALL_DATES, JSON.stringify(dates));
  }
}
