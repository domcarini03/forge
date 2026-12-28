import type { Workout, WorkoutSet, Entry, Exercise, Unit } from "./models";
export function newSet(
  workoutExerciseId: string,
  unit: Unit,
  sortOrder: number,
): WorkoutSet {
  return {
    id: crypto.randomUUID(),
    workoutExerciseId,
    unit,
    sortOrder,
    type: "working",
    completed: false,
  };
}
export function newEntry(exercise: Exercise, unit: Unit): Entry {
  const id = crypto.randomUUID();
  return { id, exercise, sets: [newSet(id, unit, 0)] };
}
export function valid(e: Exercise, s: WorkoutSet) {
  const count = e.mode === "timed" ? s.durationSeconds : s.reps;
  const load =
    e.mode === "assisted" ? s.assistance : e.mode === "weighted" ? s.load : 0;
  return (
    count !== undefined &&
    Number.isSafeInteger(count) &&
    count > 0 &&
    load !== undefined &&
    Number.isFinite(load) &&
    load >= 0 &&
    (s.rpe === undefined || (s.rpe >= 1 && s.rpe <= 10))
  );
}
export function volume(entries: Entry[], unit: Unit) {
  let sum = 0;
  for (const { exercise, sets } of entries) {
    if (exercise.mode !== "weighted") continue;
    for (const s of sets) {
      if (!s.completed || s.type === "warm-up" || !valid(exercise, s)) continue;
      const factor =
        s.unit === unit ? 1 : unit === "kg" ? 0.45359237 : 1 / 0.45359237;
      sum += (s.load ?? 0) * (s.reps ?? 0) * (exercise.pair ? 2 : 1) * factor;
    }
  }
  return sum.toLocaleString("en-US", { maximumFractionDigits: 2 }) + " " + unit;
}
export function describe(s: WorkoutSet) {
  const amount =
    s.load !== undefined
      ? s.load + " " + s.unit + " × "
      : s.assistance !== undefined
        ? s.assistance + " " + s.unit + " assist × "
        : "";
  return (
    (s.durationSeconds
      ? s.durationSeconds + " sec"
      : amount + s.reps + " reps") +
    (s.rpe ? " · RPE " + s.rpe : "") +
    (s.type === "working" ? "" : " · " + s.type)
  );
}
export function previous(history: Workout[], current: Workout, e: Exercise) {
  for (const w of history) {
    if (
      w.id === current.id ||
      w.localDate > current.localDate ||
      (w.localDate === current.localDate && w.startedAt >= current.startedAt)
    )
      continue;
    const sets = w.entries
      ?.filter(
        ({ exercise: x }) =>
          x.id === e.id &&
          x.mode === e.mode &&
          x.equipment === e.equipment &&
          !!x.pair === !!e.pair,
      )
      .flatMap((entry) =>
        entry.sets.filter((s) => s.completed && s.type !== "warm-up"),
      );
    if (sets?.length) return { date: w.localDate, sets };
  }
}
export function duration(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
