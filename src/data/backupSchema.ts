import {
  activities,
  type Measurement,
  type ProgressPhoto,
  type Workout,
  type Exercise,
  type WorkoutExercise,
  type WorkoutSet,
  type Cardio,
  type Routine,
  type Recovery,
  type StrengthGoal,
  type Settings,
} from "./models";
import { library, modes } from "./library";
import { valid } from "./session";
import { programs } from "./programs";

export type Tables = {
  settings: Settings[];
  routines: Routine[];
  workouts: Workout[];
  exercises: Exercise[];
  workoutExercises: WorkoutExercise[];
  sets: WorkoutSet[];
  cardio: Cardio[];
  goals: StrengthGoal[];
  measurements: Measurement[];
  photos: ProgressPhoto[];
  recovery: Recovery[];
};
export const labels = {
  settings: "Settings",
  routines: "Routine days",
  workouts: "Workouts",
  exercises: "Custom exercises",
  workoutExercises: "Separate exercise rows",
  sets: "Separate sets",
  cardio: "Cardio sessions",
  goals: "Strength goals",
  measurements: "Measurements",
  photos: "Photos",
  recovery: "Check-ins",
} satisfies Record<keyof Tables, string>;
export const names = Object.keys(labels) as (keyof Tables)[];
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
type Rule = (x: any) => boolean;
const string: Rule = (x) => typeof x === "string";
const text: Rule = (x) => string(x) && !!x.trim();
const number: Rule = (x) => Number.isFinite(x);
const natural: Rule = (x) => Number.isSafeInteger(x) && x >= 0;
const positive: Rule = (x) => number(x) && x > 0;
const count: Rule = (x) => natural(x) && x > 0;
const stamp: Rule = (x) => natural(x) && x <= 8640000000000000;
const flag: Rule = (x) => typeof x === "boolean";
const one =
  (...values: unknown[]): Rule =>
  (x) =>
    values.includes(x);
const unit = one("kg", "lb");
const date: Rule = (x) =>
  string(x) &&
  /^\d{4}-\d\d-\d\d$/.test(x) &&
  Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString().slice(0, 10) === x;
const list =
  (rule: Rule): Rule =>
  (x) =>
    Array.isArray(x) && x.every(rule);
const opt =
  (rule: Rule): Rule =>
  (x) =>
    x === undefined || rule(x);
const object: Rule = (x) =>
  x !== null && typeof x === "object" && !Array.isArray(x);
function shape(fields: Record<string, Rule>): Rule {
  return (x) =>
    object(x) &&
    Object.keys(x).every((k) => Object.hasOwn(fields, k)) &&
    Object.entries(fields).every(([k, rule]) => rule(x[k]));
}
const range: Rule = (x) =>
  Array.isArray(x) && x.length === 2 && x.every(count) && x[0] <= x[1];
const effort: Rule = (x) => number(x) && x >= 1 && x <= 10;
const rating = opt(one(1, 2, 3, 4, 5));
const rest: Rule = (x) => count(x) && x <= 3600;
const rev = { revision: opt(natural) };
const dated = { id: text, localDate: date, notes: opt(string), ...rev };
const personal = { ...dated, createdAt: opt(stamp) };
const exercise = shape({
  id: text,
  name: text,
  mode: one(...modes),
  equipment: text,
  primaryMuscle: text,
  secondaryMuscles: list(text),
  pair: opt(flag),
  archived: flag,
  createdAt: stamp,
});
const item = shape({
  exercise,
  exerciseId: text,
  supersetGroupId: opt(text),
  targetSets: (x) => count(x) && x <= 100,
  repRange: range,
  restSeconds: opt(rest),
  trainingGoal: opt(string),
  notes: opt(string),
});
const set = shape({
  id: text,
  workoutExerciseId: text,
  sortOrder: natural,
  load: opt(number),
  reps: opt(number),
  unit: opt(unit),
  durationSeconds: opt(number),
  assistance: opt(number),
  rpe: opt(number),
  type: one("working", "drop", "warm-up", "failure"),
  dropGroupId: opt(text),
  segmentIndex: opt(natural),
  completed: flag,
  completedAt: opt(stamp),
});
const entry = shape({
  id: text,
  exercise,
  sets: list(set),
  restSeconds: opt(rest),
  supersetGroupId: opt(text),
  repRange: opt(range),
});
const cardio = shape({
  ...dated,
  type: one(...activities),
  workoutId: opt(text),
  treadmillMode: opt(one("Run", "Walk")),
  customName: opt(text),
  durationSeconds: (x) => count(x) && x <= 86400,
  distance: opt(positive),
  distanceUnit: opt(one("mi", "km")),
  speed: opt((x) => number(x) && x >= 0),
  incline: opt(number),
  level: opt((x) => number(x) && x >= 0),
  heartRate: opt(count),
  effort: opt(effort),
});
const timer = shape({
  seconds: positive,
  startedAt: stamp,
  endsAt: stamp,
  pausedMs: opt(natural),
});
const rule = shape({ step: positive, unit, reps: count, ceiling: opt(effort) });
const variant: Rule = (x) => {
  if (!text(x)) return false;
  try {
    const v = JSON.parse(x);
    return (
      Array.isArray(v) &&
      v.length === 4 &&
      text(v[0]) &&
      one(...modes)(v[1]) &&
      text(v[2]) &&
      flag(v[3])
    );
  } catch {
    return false;
  }
};
const schema: Record<keyof Tables, Rule> = {
  settings: shape({
    id: one("local"),
    schemaVersion: one(4),
    autoRest: flag,
    roundRest: flag,
    vibrate: flag,
    weight: unit,
    distance: one("mi", "km"),
    weeklyGoal: (x) => count(x) && x <= 365,
    routineId: text,
    restSeconds: rest,
    goalRestPresets: (x) => list(rest)(x) && x.length === 3,
    theme: one("dark"),
    favorites: opt(list(variant)),
    rules: opt(
      (x) =>
        object(x) && Object.entries(x).every(([k, v]) => variant(k) && rule(v)),
    ),
    discomfort: opt(flag),
    progressionIncrement: opt(positive),
    rpeCeiling: opt(effort),
    backupTimestamp: opt(stamp),
    reminderDays: opt(one(0, 7, 14, 30)),
  }),
  routines: shape({
    id: text,
    program: one(...Object.keys(programs)),
    muscles: opt(list(text)),
    name: text,
    position: natural,
    items: list(item),
  }),
  workouts: shape({
    ...dated,
    localDate: (x) => x === "" || date(x),
    name: string,
    state: one("completed", "draft"),
    routineId: opt(text),
    startedAt: stamp,
    finishedAt: opt(stamp),
    sessionEffort: opt(effort),
    timer: opt(timer),
    entries: opt(list(entry)),
    cardio: opt(list(cardio)),
  }),
  exercises: exercise,
  workoutExercises: shape({
    id: text,
    workoutId: text,
    exerciseId: text,
    sortOrder: natural,
    notes: opt(string),
    supersetGroupId: opt(text),
  }),
  sets: set,
  cardio,
  goals: shape({
    id: text,
    exerciseId: text,
    variant: opt(variant),
    targetLoad: positive,
    targetReps: count,
    targetDate: opt(date),
    unit,
    archived: flag,
  }),
  measurements: shape({
    ...personal,
    kind: text,
    value: positive,
    unit: one("kg", "lb", "in", "cm"),
  }),
  photos: shape({
    ...personal,
    view: opt(string),
    mimeType: one("image/jpeg", "image/png", "image/webp"),
    imageBlob: (x) => x instanceof Blob && x.size > 0,
  }),
  recovery: shape({
    ...personal,
    energy: rating,
    sleepQuality: rating,
    motivation: rating,
    readiness: rating,
    soreness: rating,
    muscleGroups: opt(list(text)),
  }),
};
export function validate(t: Tables, retired: string[]) {
  check(
    object(t) && Object.keys(t).length === names.length,
    "Incomplete or unexpected backup tables.",
  );
  for (const name of names) {
    const rows = t[name];
    check(Array.isArray(rows), "Missing " + name + " table.");
    const seen = new Set<string>();
    rows.forEach((row, i) => {
      check(schema[name](row), "Invalid " + name + " record " + (i + 1) + ".");
      check(!seen.has(row.id), "Duplicate ID in " + name + ".");
      seen.add(row.id);
    });
  }
  check(
    t.settings.length === 1 &&
      t.routines.some((r) => r.id === t.settings[0].routineId),
    "Missing settings or selected routine.",
  );
  for (const p of Object.keys(programs))
    check(
      t.routines.some((r) => r.program === p),
      "Missing routine program.",
    );
  check(list(text)(retired), "Invalid routine history.");
  const routineIds = new Set([...retired, ...t.routines.map((r) => r.id)]);
  const exercises = new Map(library.map((e) => [e.id, e]));
  for (const e of t.exercises) {
    check(!e.id.startsWith("forge/"), "Invalid custom exercise ID.");
    exercises.set(e.id, e);
  }
  for (const r of t.routines)
    for (const i of r.items)
      check(
        i.exercise.id === i.exerciseId && exercises.has(i.exerciseId),
        "Broken routine exercise reference.",
      );
  const workouts = new Map(t.workouts.map((w) => [w.id, w]));
  check(
    t.workouts.filter((w) => w.state === "draft").length <= 1,
    "Multiple active drafts.",
  );
  const entries = new Set<string>(),
    sets = new Set<string>(),
    sessions = new Set<string>();
  function checkSet(s: WorkoutSet, id: string, e: Exercise, w: Workout) {
    check(
      s.workoutExerciseId === id && !sets.has(JSON.stringify([w.id, s.id])),
      "Duplicate or unlinked workout set.",
    );
    sets.add(JSON.stringify([w.id, s.id]));
    check(
      w.state === "draft" || s.completed,
      "Incomplete set in a finished workout.",
    );
    check(!s.completed || valid(e, s), "Invalid completed set.");
    check(
      !["weighted", "assisted"].includes(e.mode) || !!s.unit,
      "Missing set unit.",
    );
    check(
      (s.type === "drop") === !!s.dropGroupId &&
        (!s.dropGroupId || e.mode === "weighted"),
      "Invalid drop group.",
    );
  }
  function checkCardio(c: Cardio, draft?: Workout) {
    const w = c.workoutId ? workouts.get(c.workoutId) : undefined;
    check(
      !sessions.has(c.id) &&
        (draft
          ? w === draft
          : !c.workoutId ||
            (w?.state === "completed" && w.localDate === c.localDate)),
      "Duplicate or unlinked cardio session.",
    );
    sessions.add(c.id);
    check(
      ((!c.distance && c.speed === undefined) || c.distanceUnit) &&
        (!c.treadmillMode || c.type === "Treadmill"),
      "Invalid cardio units or activity.",
    );
  }
  for (const w of t.workouts) {
    check(
      !w.routineId || routineIds.has(w.routineId),
      "Unrecognized workout routine.",
    );
    if (w.state === "completed")
      check(
        date(w.localDate) &&
          text(w.name) &&
          w.finishedAt !== undefined &&
          w.finishedAt >= w.startedAt &&
          !w.timer &&
          !w.cardio?.length,
        "Invalid finished workout.",
      );
    for (const e of w.entries ?? []) {
      check(
        !entries.has(JSON.stringify([w.id, e.id])) &&
          exercises.has(e.exercise.id),
        "Duplicate or unknown workout exercise.",
      );
      entries.add(JSON.stringify([w.id, e.id]));
      for (const s of e.sets) checkSet(s, e.id, e.exercise, w);
    }
    for (const c of w.cardio ?? []) checkCardio(c, w);
  }
  const separate = new Map(t.workoutExercises.map((e) => [e.id, e]));
  for (const e of t.workoutExercises) {
    check(
      !entries.has(JSON.stringify([e.workoutId, e.id])) &&
        workouts.has(e.workoutId) &&
        exercises.has(e.exerciseId),
      "Unlinked exercise row.",
    );
    entries.add(JSON.stringify([e.workoutId, e.id]));
  }
  for (const s of t.sets) {
    const e = separate.get(s.workoutExerciseId);
    check(e, "Missing set parent.");
    checkSet(s, e.id, exercises.get(e.exerciseId)!, workouts.get(e.workoutId)!);
  }
  for (const c of t.cardio) checkCardio(c);
  for (const g of t.goals)
    check(
      exercises.has(g.exerciseId) &&
        (g.variant
          ? JSON.parse(g.variant)[0] === g.exerciseId &&
            JSON.parse(g.variant)[1] === "weighted"
          : exercises.get(g.exerciseId)?.mode === "weighted"),
      "Invalid goal exercise.",
    );
  for (const v of [
    ...(t.settings[0].favorites ?? []),
    ...Object.keys(t.settings[0].rules ?? {}),
  ])
    check(exercises.has(JSON.parse(v)[0]), "Unknown exercise preference.");
  check(
    new Set(t.recovery.map((r) => r.localDate)).size === t.recovery.length,
    "Duplicate daily check-in.",
  );
  const dimensions = new Map<string, boolean>();
  for (const m of t.measurements) {
    check(
      (dimensions.get(m.kind) ?? unit(m.unit)) === unit(m.unit),
      "Incompatible measurement units.",
    );
    dimensions.set(m.kind, unit(m.unit));
  }
}
