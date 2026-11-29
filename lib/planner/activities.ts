import { weekdays } from "@/lib/profile/routine";
import type { RoutineActivity } from "@/lib/profile/model";
import type { PlanActivity } from "./contract";

function localClock(now: number, timeZone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now).map(({ type, value }) => [type, value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minute: Number(parts.hour) * 60 + Number(parts.minute) };
}

export function localDate(now: number, timeZone: string) {
  return localClock(now, timeZone).date;
}

export function shiftDate(date: string, days: number) {
  return new Date(Date.parse(date + "T00:00:00Z") + days * 86_400_000).toISOString().slice(0, 10);
}

function dayOf(date: string) {
  return weekdays[(new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7];
}

export function expandRoutine(routine: readonly RoutineActivity[], date: string, timeZone: string, now: number) {
  const current = localClock(now, timeZone);
  const minute = current.date === date ? current.minute : current.date < date ? -Infinity : Infinity;
  const occurrences = [-1, 0].flatMap((offset) => {
    const startDate = shiftDate(date, offset);
    const weekday = dayOf(startDate);
    return routine.flatMap((item): PlanActivity[] => {
      if (!item.days.includes(weekday)) return [];
      const [hours, minutes] = item.start.split(":").map(Number);
      const startMinute = hours * 60 + minutes + offset * 1440;
      const endMinute = startMinute + item.duration;
      if (endMinute <= 0) return [];
      return [{
        occurrenceId: `${item.id}/${startDate}`, startDate, startMinute, endMinute, original: item,
        phase: minute >= endMinute ? "elapsed" : minute >= startMinute ? "in-progress" : "upcoming",
        overlaps: false,
      }];
    });
  });
  occurrences.sort((a, b) => a.startMinute - b.startMinute || a.occurrenceId.localeCompare(b.occurrenceId));
  return occurrences.map((item) => ({ ...item, overlaps: occurrences.some((other) =>
    other !== item && other.startMinute < item.endMinute && item.startMinute < other.endMinute) }));
}
