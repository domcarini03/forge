import type {
  Workout,
  Exercise,
  Unit,
  StrengthGoal,
  Settings,
  WorkoutSet,
} from "./models";
import { valid } from "./session";
import { rounds } from "./training";

export const fmt = (x: number) =>
  x.toLocaleString("en-US", { maximumFractionDigits: 2 });
export const convert = (x: number, from: Unit, to: Unit) =>
  from === to ? x : to === "kg" ? x * 0.45359237 : x / 0.45359237;
export const variant = (e: Exercise) =>
  JSON.stringify([e.id, e.mode, e.equipment, !!e.pair]);
export type Lift = {
  exercise: Exercise;
  workout: Workout;
  sets: WorkoutSet[];
  volume: number;
  load?: number;
  assist?: number;
  reps: number;
  seconds: number;
  superSet?: string;
};
export type RecordEvent = { lift: Lift; label: string };
export function analyze(history: Workout[], unit: Unit) {
  const lifts: Lift[] = [],
    records: RecordEvent[] = [];
  const best = new Map<string, number>(),
    reps = new Map<string, Lift>();
  for (const workout of history
    .filter((w) => w.state === "completed")
    .sort(
      (a, b) =>
        a.localDate.localeCompare(b.localDate) || a.startedAt - b.startedAt,
    )) {
    const session = new Map<string, Lift[]>();
    for (const { exercise, sets, supersetGroupId } of workout.entries ?? []) {
      const key = variant(exercise);
      for (const group of rounds(
        sets.filter(
          (s) => s.completed && s.type !== "warm-up" && valid(exercise, s),
        ),
      )) {
        const first = group[0];
        const load =
          exercise.mode === "weighted"
            ? convert(first.load!, first.unit ?? unit, unit)
            : undefined;
        const assist =
          exercise.mode === "assisted"
            ? convert(first.assistance!, first.unit ?? unit, unit)
            : undefined;
        const volume =
          load === undefined
            ? 0
            : group.reduce(
                (n, s) =>
                  n +
                  convert(s.load!, s.unit ?? unit, unit) *
                    s.reps! *
                    (exercise.pair ? 2 : 1),
                0,
              );
        const lift = {
          exercise,
          workout,
          sets: group,
          load,
          assist,
          volume,
          reps: first.reps ?? 0,
          seconds: first.durationSeconds ?? 0,
          superSet: supersetGroupId,
        };
        lifts.push(lift);
        if (exercise.mode === "timed") continue;
        if (!session.has(key)) session.set(key, []);
        session.get(key)!.push(lift);
      }
    }
    // Compare session bests against earlier sessions only.
    for (const [key, rows] of session) {
      const byLoad = new Map<string, Lift>();
      for (const l of rows) {
        const k = key + ":" + (l.load ?? l.assist ?? 0).toFixed(6);
        if (l.reps > (byLoad.get(k)?.reps ?? 0)) byLoad.set(k, l);
      }
      const max = Math.max(...rows.map((l) => l.load ?? 0));
      const previous = best.get(key);
      for (const [k, lift] of byLoad) {
        const weight =
          previous !== undefined && max > previous + 1e-7 && lift.load === max;
        const rep = reps.has(k) && lift.reps > reps.get(k)!.reps;
        if (previous === undefined || weight || rep)
          records.push({
            lift,
            label:
              previous === undefined
                ? "Baseline"
                : weight
                  ? "Weight PR"
                  : "Rep PR",
          });
        if (!reps.has(k) || rep) reps.set(k, lift);
      }
      best.set(key, Math.max(previous ?? 0, max));
    }
  }
  return { lifts, records: records.reverse(), reps: [...reps.values()] };
}
export function estimate(l: Lift) {
  return l.load &&
    l.reps <= 10 &&
    l.sets[0].type !== "drop" &&
    !l.sets[0].dropGroupId
    ? l.load * (l.reps === 1 ? 1 : 1 + l.reps / 30)
    : 0;
}
export function progress(goal: StrengthGoal, lifts: Lift[], unit: Unit) {
  const target = convert(goal.targetLoad, goal.unit, unit);
  const best = lifts
    .filter(
      (l) =>
        l.exercise.id === goal.exerciseId &&
        (!goal.variant || variant(l.exercise) === goal.variant) &&
        l.load !== undefined &&
        l.reps >= goal.targetReps,
    )
    .sort((a, b) => b.load! - a.load!)[0];
  const ratio = (best?.load ?? 0) / target;
  return { best, percent: ratio >= 1 - 1e-9 ? 100 : Math.floor(ratio * 100) };
}
export function muscles(rows: Lift[], secondary = false) {
  const groups = new Map<
    string,
    { sets: number; days: Set<string>; volume: number }
  >();
  for (const l of rows) {
    const e = l.exercise;
    for (const name of new Set(
      secondary
        ? (e.secondaryMuscles ?? []).filter((m) => m !== e.primaryMuscle)
        : [e.primaryMuscle || "Unspecified"],
    )) {
      const g = groups.get(name) ?? {
        sets: 0,
        days: new Set<string>(),
        volume: 0,
      };
      g.sets++;
      g.days.add(l.workout.localDate);
      if (!secondary) g.volume += l.volume;
      groups.set(name, g);
    }
  }
  return [...groups].sort((a, b) => b[1].sets - a[1].sets);
}
export function suggest(rows: Lift[], settings: Settings) {
  const rule = rows.length
    ? settings.rules?.[variant(rows[0].exercise)]
    : undefined;
  if (!rule || settings.discomfort) return;
  const sessions = [...new Set(rows.map((l) => l.workout))].slice(-2);
  if (sessions.length !== 2) return;
  const [a, b] = sessions.map((w) => rows.filter((l) => l.workout === w));
  const load = b[0].load;
  if (
    !load ||
    a.length !== b.length ||
    [...a, ...b].some(
      (l) =>
        !l.load ||
        Math.abs(l.load - load) > 1e-6 ||
        l.sets[0].type !== "working" ||
        l.sets[0].dropGroupId ||
        l.reps < rule.reps ||
        (rule.ceiling !== undefined &&
          (l.sets[0].rpe ?? Infinity) >= rule.ceiling),
    )
  )
    return;
  return load + convert(rule.step, rule.unit, settings.weight);
}
