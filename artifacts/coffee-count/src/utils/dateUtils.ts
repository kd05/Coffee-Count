export function getTodayString(): string {
  const now = new Date();
  return formatDate(now);
}

export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateString(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function getLastNDates(n: number, fromDate?: string): string[] {
  const end = fromDate ? parseDateString(fromDate) : new Date();
  const dates: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    dates.push(formatDate(d));
  }
  return dates;
}

export function formatDisplayDate(dateStr: string): string {
  const today = getTodayString();
  const yesterday = getLastNDates(2)[0];

  if (dateStr === today) return "Today";
  if (dateStr === yesterday) return "Yesterday";

  const date = parseDateString(dateStr);
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function formatShortDate(dateStr: string): string {
  const date = parseDateString(dateStr);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatDayLabel(dateStr: string): string {
  const today = getTodayString();
  if (dateStr === today) return "Today";
  const date = parseDateString(dateStr);
  return date.toLocaleDateString("en-US", { weekday: "short" });
}

export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
