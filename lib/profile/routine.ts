import { categoryOptions, dayOptions, scheduleOptions, settingOptions, type Day, type RoutineActivity } from "./model";

export const weekdays = Object.keys(dayOptions) as Day[];
const minutesPerDay = 24 * 60;
const minutesPerWeek = 7 * minutesPerDay;

function minutesFromStart(start: string) {
  const [hours, minutes] = start.split(":").map(Number);
  return hours * 60 + minutes;
}

type Interval = { start: number; end: number; activity: RoutineActivity };

export function routineOverlaps(activities: readonly RoutineActivity[]) {
  const intervals: Interval[] = activities.flatMap((activity) => activity.days.map((day) => {
    const start = weekdays.indexOf(day) * minutesPerDay + minutesFromStart(activity.start);
    return { start, end: start + activity.duration, activity };
  }));
  const seen = new Set<string>();
  const overlaps: [RoutineActivity, RoutineActivity][] = [];

  intervals.forEach((left, index) => {
    for (const right of intervals.slice(index + 1)) {
      if (left.activity.id === right.activity.id) continue;
      const key = [left.activity.id, right.activity.id].sort().join("/");
      if (seen.has(key)) continue;
      if ([-minutesPerWeek, 0, minutesPerWeek].some((shift) =>
        left.start < right.end + shift && right.start + shift < left.end,
      )) {
        seen.add(key);
        overlaps.push([left.activity, right.activity]);
      }
    }
  });
  return overlaps;
}

export function activityDescription(activity: RoutineActivity) {
  return [
    activity.start,
    `${activity.duration} min`,
    weekdays.filter((day) => activity.days.includes(day)).map((day) => dayOptions[day].slice(0, 3)).join(", "),
    settingOptions[activity.setting],
    scheduleOptions[activity.schedule],
    categoryOptions[activity.category],
  ].join(" · ");
}
