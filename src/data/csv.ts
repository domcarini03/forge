import type { Tables } from "./backupSchema";
import { library } from "./library";
import { convert } from "./analytics";
import { distance } from "./cardio";
import type {
  WorkoutSet,
  Exercise,
  Workout,
  Entry,
  WorkoutExercise,
} from "./models";
export const exportsList = {
  workouts: "Workout sessions",
  sets: "Individual sets",
  cardio: "Cardio activities",
  measurements: "Body measurements",
  goals: "Strength goals",
  recovery: "Recovery logs",
};
export type ExportName = keyof typeof exportsList;
type Cell = string | number | boolean | undefined;
function cell(x: Cell) {
  let s = String(x ?? "");
  if (
    typeof x === "string" &&
    (/^[\s\u0000-\u001f\u200b]*[=+@\-＝＋－＠]/u.test(x) || /^[\t\r\n]/.test(x))
  )
    s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
const iso = (ms?: number) =>
  ms === undefined ? undefined : new Date(ms).toISOString();
const round = (x: number) => Math.round(x * 1e6) / 1e6;
export function csv(t: Tables, kind: ExportName) {
  const { weight, distance: unit } = t.settings[0];
  const length = weight === "kg" ? "cm" : "in";
  const rows: Cell[][] = [];
  const exercises = new Map([...library, ...t.exercises].map((e) => [e.id, e]));
  const workouts = new Map(t.workouts.map((w) => [w.id, w]));
  const mass = (x?: number, u?: string) =>
    x === undefined || !u
      ? undefined
      : round(convert(x, u as "kg" | "lb", weight));
  switch (kind) {
    case "workouts":
      rows.push([
        "Workout ID",
        "Local date",
        "Session",
        "Status",
        "Routine ID",
        "Started UTC",
        "Finished UTC",
        "Duration seconds",
        "Effort",
        "Notes",
      ]);
      for (const w of t.workouts)
        rows.push([
          w.id,
          w.localDate,
          w.name,
          w.state,
          w.routineId,
          iso(w.startedAt),
          iso(w.finishedAt),
          w.finishedAt === undefined
            ? undefined
            : round((w.finishedAt - w.startedAt) / 1000),
          w.sessionEffort,
          w.notes,
        ]);
      break;
    case "sets": {
      rows.push([
        "Workout ID",
        "Local date",
        "Status",
        "Entry ID",
        "Exercise ID",
        "Exercise",
        "Mode",
        "Equipment",
        "Paired dumbbells",
        "Superset ID",
        "Set ID",
        "Set number",
        "Type",
        "Drop group",
        "Segment",
        "Completed",
        "Completed UTC",
        "Load (" + weight + ")",
        "Reps",
        "Seconds",
        "Assistance (" + weight + ")",
        "RPE",
        "Original load",
        "Original unit",
        "Original assistance",
      ]);
      function add(
        w: Workout,
        e: Entry | WorkoutExercise,
        x: Exercise,
        s: WorkoutSet,
      ) {
        rows.push([
          w.id,
          w.localDate,
          w.state,
          e.id,
          x.id,
          x.name,
          x.mode,
          x.equipment,
          !!x.pair,
          e.supersetGroupId,
          s.id,
          s.sortOrder + 1,
          s.type,
          s.dropGroupId,
          s.segmentIndex === undefined ? undefined : s.segmentIndex + 1,
          s.completed,
          iso(s.completedAt),
          mass(s.load, s.unit),
          s.reps,
          s.durationSeconds,
          mass(s.assistance, s.unit),
          s.rpe,
          s.load,
          s.unit,
          s.assistance,
        ]);
      }
      for (const w of t.workouts)
        for (const e of w.entries ?? [])
          for (const s of e.sets) add(w, e, e.exercise, s);
      const parents = new Map(t.workoutExercises.map((e) => [e.id, e]));
      for (const s of t.sets) {
        const e = parents.get(s.workoutExerciseId)!;
        add(workouts.get(e.workoutId)!, e, exercises.get(e.exerciseId)!, s);
      }
      break;
    }
    case "cardio":
      rows.push([
        "Cardio ID",
        "Local date",
        "Workout ID",
        "Status",
        "Activity",
        "Treadmill mode",
        "Custom name",
        "Duration seconds",
        "Distance (" + unit + ")",
        "Speed (" + unit + "/h)",
        "Incline percent",
        "Resistance",
        "Heart rate bpm",
        "Effort",
        "Notes",
      ]);
      for (const c of [
        ...t.cardio,
        ...t.workouts.flatMap((w) => w.cardio ?? []),
      ]) {
        const w = c.workoutId ? workouts.get(c.workoutId) : undefined;
        rows.push([
          c.id,
          w?.localDate ?? c.localDate,
          c.workoutId,
          w?.state ?? "completed",
          c.type,
          c.treadmillMode,
          c.customName,
          c.durationSeconds,
          c.distance === undefined ? undefined : round(distance(c, unit)),
          c.speed === undefined
            ? undefined
            : round(distance({ ...c, distance: c.speed }, unit)),
          c.incline,
          c.level,
          c.heartRate,
          c.effort,
          c.notes,
        ]);
      }
      break;
    case "measurements":
      rows.push([
        "Measurement ID",
        "Local date",
        "Measurement",
        "Value",
        "Unit",
        "Original value",
        "Original unit",
        "Notes",
      ]);
      for (const m of t.measurements) {
        const isWeight = ["kg", "lb"].includes(m.unit);
        rows.push([
          m.id,
          m.localDate,
          m.kind,
          isWeight
            ? mass(m.value, m.unit)
            : round(
                m.unit === length
                  ? m.value
                  : length === "cm"
                    ? m.value * 2.54
                    : m.value / 2.54,
              ),
          isWeight ? weight : length,
          m.value,
          m.unit,
          m.notes,
        ]);
      }
      break;
    case "goals":
      rows.push([
        "Goal ID",
        "Exercise ID",
        "Exercise",
        "Target weight (" + weight + ")",
        "Target reps",
        "Target date",
        "Archived",
        "Original weight",
        "Original unit",
      ]);
      for (const g of t.goals)
        rows.push([
          g.id,
          g.exerciseId,
          exercises.get(g.exerciseId)?.name,
          mass(g.targetLoad, g.unit),
          g.targetReps,
          g.targetDate,
          g.archived,
          g.targetLoad,
          g.unit,
        ]);
      break;
    case "recovery":
      rows.push([
        "Check-in ID",
        "Local date",
        "Energy",
        "Sleep quality",
        "Soreness",
        "Motivation",
        "Readiness",
        "Muscles",
        "Notes",
      ]);
      for (const r of t.recovery)
        rows.push([
          r.id,
          r.localDate,
          r.energy,
          r.sleepQuality,
          r.soreness,
          r.motivation,
          r.readiness,
          r.muscleGroups?.join(", "),
          r.notes,
        ]);
  }
  return new Blob(
    ["\uFEFF", rows.map((r) => r.map(cell).join(",")).join("\r\n"), "\r\n"],
    { type: "text/csv;charset=utf-8" },
  );
}
