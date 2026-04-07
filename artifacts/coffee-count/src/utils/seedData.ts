import { CoffeeEntry, DailyLog, DrinkType } from "@/src/types";
import { getLastNDates } from "./dateUtils";
import { generateId } from "./statsUtils";
import { DRINK_PRESETS } from "@/src/data/drinkPresets";
import { saveLogForDate } from "@/src/storage";

const DRINK_TYPES: DrinkType[] = [
  "espresso",
  "americano",
  "latte",
  "cappuccino",
  "cold_brew",
  "pour_over",
  "drip",
  "macchiato",
];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateEntriesForDay(date: string, count: number): CoffeeEntry[] {
  const entries: CoffeeEntry[] = [];
  const baseHour = 7;
  for (let i = 0; i < count; i++) {
    const drinkType = randomFrom(DRINK_TYPES);
    const preset = DRINK_PRESETS.find((p) => p.id === drinkType)!;
    const hour = baseHour + i * 3 + randomInt(0, 1);
    const minute = randomInt(0, 59);
    const dateObj = new Date(date + "T" + String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0") + ":00");

    entries.push({
      id: generateId(),
      drinkType,
      caffeinemg: preset.caffeinemg,
      timestamp: dateObj.getTime(),
    });
  }
  return entries;
}

export async function loadSeedData(): Promise<void> {
  const dates = getLastNDates(14);
  for (const date of dates) {
    const count = randomInt(1, 4);
    const entries = generateEntriesForDay(date, count);
    const log: DailyLog = { date, entries };
    await saveLogForDate(log);
  }
}
