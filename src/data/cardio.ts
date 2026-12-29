import type { Cardio, Settings } from "./models";
export type Distance = Settings["distance"];
export const title = (c: Cardio) =>
  c.type === "Other"
    ? c.customName || "Other"
    : c.type === "Treadmill" && c.treadmillMode
      ? "Treadmill " + c.treadmillMode.toLowerCase()
      : c.type;
export const running = (c: Cardio) =>
  c.type === "Outdoor run" ||
  (c.type === "Treadmill" && c.treadmillMode === "Run");
export function distance(c: Cardio, unit: Distance) {
  if (!c.distanceUnit || !c.distance || c.distance <= 0) return 0;
  return (
    c.distance *
    (unit === c.distanceUnit ? 1 : unit === "km" ? 1.609344 : 1 / 1.609344)
  );
}
export function pace(seconds: number) {
  const n = Math.round(seconds);
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}
export const seconds = (rows: Cardio[]) =>
  rows.reduce((n, c) => n + c.durationSeconds, 0);
export function runningStats(rows: Cardio[], unit: Distance) {
  const runs = rows.filter(
    (c) => running(c) && distance(c, unit) > 0 && c.durationSeconds > 0,
  );
  const totalDistance = runs.reduce((n, c) => n + distance(c, unit), 0);
  const fastest = new Map<string, Cardio>();
  let longest: Cardio | undefined;
  for (const c of runs) {
    if (!longest || distance(c, unit) > distance(longest, unit)) longest = c;
    const best = fastest.get(c.type);
    if (
      !best ||
      c.durationSeconds / distance(c, unit) <
        best.durationSeconds / distance(best, unit)
    )
      fastest.set(c.type, c);
  }
  return {
    runs,
    distance: totalDistance,
    pace: totalDistance ? seconds(runs) / totalDistance : undefined,
    longest,
    fastest,
  };
}
export const activityName = (c: Cardio) =>
  c.type === "Other" && c.customName ? "Custom · " + c.customName : title(c);
export function byActivity(rows: Cardio[], unit: Distance) {
  const totals = new Map<
    string,
    { count: number; seconds: number; distance: number }
  >();
  for (const c of rows) {
    const name = activityName(c);
    const t = totals.get(name) ?? { count: 0, seconds: 0, distance: 0 };
    t.count++;
    t.seconds += c.durationSeconds;
    t.distance += distance(c, unit);
    totals.set(name, t);
  }
  return [...totals];
}
