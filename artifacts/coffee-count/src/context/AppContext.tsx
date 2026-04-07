import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  UserSettings,
  CoffeeEntry,
  DailyLog,
  DrinkType,
} from "@/src/types";
import {
  getSettings,
  saveSettings,
  getLogForDate,
  addEntry,
  removeEntry,
  getAllDates,
  getLogsForRange,
} from "@/src/storage";
import { generateId } from "@/src/utils/statsUtils";
import { getTodayString, getLastNDates } from "@/src/utils/dateUtils";
import { getDrinkPreset } from "@/src/data/drinkPresets";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

interface AppContextValue {
  settings: UserSettings;
  todayLog: DailyLog;
  allLogs: DailyLog[];
  isLoaded: boolean;
  lastAddedEntry: CoffeeEntry | null;

  updateSettings: (s: Partial<UserSettings>) => Promise<void>;
  logDrink: (drinkType: DrinkType, caffeineOverride?: number, customLabel?: string) => Promise<void>;
  undoLastEntry: () => Promise<void>;
  deleteEntry: (date: string, entryId: string) => Promise<void>;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>({
    dailyGoal: 3,
    favoriteDrinks: ["espresso", "latte", "americano"],
    notificationsEnabled: false,
    notificationHour: 9,
    notificationMinute: 0,
    onboardingComplete: false,
    customCaffeine: {},
  });
  const [todayLog, setTodayLog] = useState<DailyLog>({
    date: getTodayString(),
    entries: [],
  });
  const [allLogs, setAllLogs] = useState<DailyLog[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [lastAddedEntry, setLastAddedEntry] = useState<CoffeeEntry | null>(null);

  const loadData = useCallback(async () => {
    const [s, today] = await Promise.all([
      getSettings(),
      getLogForDate(getTodayString()),
    ]);
    setSettings(s);
    setTodayLog(today);

    const dates = await getAllDates();
    const logs = await getLogsForRange(dates);
    setAllLogs(logs);
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateSettings = useCallback(async (partial: Partial<UserSettings>) => {
    await saveSettings(partial);
    const updated = await getSettings();
    setSettings(updated);
  }, []);

  const logDrink = useCallback(
    async (drinkType: DrinkType, caffeineOverride?: number, customLabel?: string) => {
      const preset = getDrinkPreset(drinkType);
      const caffeine =
        caffeineOverride ??
        settings.customCaffeine[drinkType] ??
        preset.caffeinemg;

      const entry: CoffeeEntry = {
        id: generateId(),
        drinkType,
        caffeinemg: caffeine,
        customLabel,
        timestamp: Date.now(),
      };

      const today = getTodayString();
      await addEntry(today, entry);
      setLastAddedEntry(entry);

      const updatedLog = await getLogForDate(today);
      setTodayLog(updatedLog);

      const dates = await getAllDates();
      const logs = await getLogsForRange(dates);
      setAllLogs(logs);

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    },
    [settings.customCaffeine]
  );

  const undoLastEntry = useCallback(async () => {
    if (!lastAddedEntry) return;
    const today = getTodayString();
    await removeEntry(today, lastAddedEntry.id);
    setLastAddedEntry(null);

    const updatedLog = await getLogForDate(today);
    setTodayLog(updatedLog);

    const dates = await getAllDates();
    const logs = await getLogsForRange(dates);
    setAllLogs(logs);

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [lastAddedEntry]);

  const deleteEntry = useCallback(async (date: string, entryId: string) => {
    await removeEntry(date, entryId);
    const today = getTodayString();
    if (date === today) {
      const updatedLog = await getLogForDate(today);
      setTodayLog(updatedLog);
    }
    const dates = await getAllDates();
    const logs = await getLogsForRange(dates);
    setAllLogs(logs);

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, []);

  const refreshData = useCallback(async () => {
    await loadData();
  }, [loadData]);

  return (
    <AppContext.Provider
      value={{
        settings,
        todayLog,
        allLogs,
        isLoaded,
        lastAddedEntry,
        updateSettings,
        logDrink,
        undoLastEntry,
        deleteEntry,
        refreshData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
