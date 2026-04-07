export type DrinkType =
  | "espresso"
  | "americano"
  | "latte"
  | "cappuccino"
  | "cold_brew"
  | "pour_over"
  | "drip"
  | "macchiato"
  | "flat_white"
  | "mocha"
  | "cortado"
  | "custom";

export interface DrinkPreset {
  id: DrinkType;
  label: string;
  caffeinemg: number;
  icon: string;
}

export interface CoffeeEntry {
  id: string;
  drinkType: DrinkType;
  caffeinemg: number;
  customLabel?: string;
  timestamp: number;
  notes?: string;
}

export interface DailyLog {
  date: string;
  entries: CoffeeEntry[];
}

export interface UserSettings {
  dailyGoal: number;
  favoriteDrinks: DrinkType[];
  notificationsEnabled: boolean;
  notificationHour: number;
  notificationMinute: number;
  onboardingComplete: boolean;
  customCaffeine: Partial<Record<DrinkType, number>>;
}

export interface WeeklyStats {
  dates: string[];
  counts: number[];
  caffeines: number[];
}

export interface AllTimeStats {
  totalEntries: number;
  totalDays: number;
  currentStreak: number;
  longestStreak: number;
  averagePerDay: number;
  goalHitRate: number;
  totalCaffeine: number;
  mostConsumedDrink: DrinkType | null;
}
