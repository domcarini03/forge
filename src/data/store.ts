import Dexie, { type Table } from "dexie";
import {
  activities,
  type Exercise,
  type Unit,
  type Routine,
  type Settings,
  type Workout,
  type Cardio,
} from "./models";
export function localDate(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
const db = new Dexie("forge") as Dexie & {
  exercises: Table<Exercise, string>;
  routines: Table<Routine, string>;
  settings: Table<Settings, string>;
  workouts: Table<Workout, string>;
  cardio: Table<Cardio, string>;
};
db.version(1).stores({
  routines: "id,position",
  settings: "id",
  workouts: "id,state,localDate",
  cardio: "id,localDate,workoutId",
  exercises: "id",
  workoutExercises: "id,workoutId,exerciseId",
  sets: "id,workoutExerciseId",
  measurements: "id,localDate",
  photos: "id,localDate",
  recovery: "id,localDate",
  goals: "id,exerciseId",
});
db.on("populate", async () => {
  await db.routines.bulkAdd(
    ["Push", "Pull", "Legs", "Upper", "Lower"].map((name, position) => ({
      id: name.toLowerCase(),
      name,
      position,
      items: [],
    })),
  );
  await db.settings.add({
    id: "local",
    schemaVersion: 1,
    weight: "lb",
    distance: "mi",
    weeklyGoal: 5,
    routineId: "push",
    restSeconds: 120,
    goalRestPresets: [180, 120, 60],
    theme: "dark",
    progressionIncrement: 5,
  });
});
export async function read() {
  const [settings, routines, workouts, cardio] = await Promise.all([
    db.settings.get("local"),
    db.routines.orderBy("position").toArray(),
    db.workouts.toArray(),
    db.cardio.toArray(),
  ]);
  if (!settings) throw Error("Missing preferences");
  return {
    settings,
    routines,
    draft: workouts.find((w) => w.state === "draft"),
    completed: workouts.filter((w) => w.state === "completed"),
    cardio,
  };
}
export function selectRoutine(id: string) {
  return db.transaction("rw", db.settings, db.routines, async () => {
    if (!(await db.routines.get(id))) throw Error();
    await db.settings.update("local", { routineId: id });
  });
}
export function start(routine?: Routine) {
  return db.transaction("rw", db.workouts, async () => {
    if (await db.workouts.where("state").equals("draft").count()) return;
    await db.workouts.add({
      id: crypto.randomUUID(),
      name: routine?.name ?? "Custom",
      routineId: routine?.id,
      state: "draft",
      localDate: localDate(),
      startedAt: Date.now(),
    });
  });
}
export function logCardio(type: Cardio["type"], minutes: number) {
  if (
    !activities.includes(type) ||
    !Number.isSafeInteger(minutes) ||
    minutes < 1 ||
    minutes > 1440
  )
    throw Error();
  return db.cardio.add({
    id: crypto.randomUUID(),
    type,
    localDate: localDate(),
    durationSeconds: minutes * 60,
  });
}
export const customExercises = () => db.exercises.toArray();
export const changeUnit = (weight: Unit) =>
  db.settings.update("local", { weight });
export function saveExercise(exercise: Exercise) {
  if (!exercise.name.trim() || exercise.id.startsWith("forge/")) throw Error();
  return db.exercises.put(exercise);
}
// Compare revisions inside the same transaction to reject stale tabs.
export function writeWorkout(before: Workout, after?: Workout) {
  return db.transaction("rw", db.workouts, async () => {
    const current = await db.workouts.get(before.id);
    if (
      !current ||
      current.state !== before.state ||
      current.revision !== before.revision
    )
      throw Error("Session changed");
    if (after) await db.workouts.put(after);
    else await db.workouts.delete(before.id);
  });
}
