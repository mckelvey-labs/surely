export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatIsoTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function parseIsoDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

export function parseLocalDateTime(dateValue: string, timeValue: string): Date | null {
  const date = parseIsoDate(dateValue);
  if (!date) return null;
  const match = /^(\d{2}):(\d{2})$/.exec((timeValue || "08:00").trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function addCalendarDays(isoDate: string, days: number): string | null {
  const date = parseIsoDate(isoDate);
  if (!date || !Number.isFinite(days)) return null;
  date.setDate(date.getDate() + days);
  return formatIsoDate(date);
}

export function endOfDay(isoDate: string): Date | null {
  const date = parseIsoDate(isoDate);
  if (!date) return null;
  date.setHours(23, 59, 0, 0);
  return date;
}

export function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatClockTime(date: Date): string {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(date);
}

export function isEndOfDay(date: Date): boolean {
  return date.getHours() === 23 && date.getMinutes() === 59;
}

export function formatWhen(due: Date, now: Date): string {
  const dueDay = formatIsoDate(due);
  const today = formatIsoDate(now);
  const tomorrow = formatIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const yesterday = formatIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const relative = dueDay === today ? "today" : dueDay === tomorrow ? "tomorrow" : dueDay === yesterday ? "yesterday" : "";
  if (isEndOfDay(due)) {
    return relative ? `${relative} (end of day)` : `${formatLongDate(due)} (end of day)`;
  }
  const time = formatClockTime(due);
  if (relative) return `${relative} at ${time}`;
  return `${formatLongDate(due)} at ${time}`;
}

export function formatStamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${formatLongDate(date)} at ${formatClockTime(date)}`;
}

export function shiftHours(now: Date, hours: number): Date {
  return new Date(now.getTime() + hours * 3_600_000);
}
