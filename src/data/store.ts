import { presets, type Program } from "./programs";
import { instantiate } from "./training";
import Dexie, { type Table } from "dexie";
import {
  type Measurement,
  type Recovery,
  type ProgressPhoto,
  type StrengthGoal,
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
export const db = new Dexie("forge") as Dexie & {
  measurements: Table<Measurement, string>;
  recovery: Table<Recovery, string>;
  photos: Table<ProgressPhoto, string>;
  goals: Table<StrengthGoal, string>;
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
const defaults = {
  schemaVersion: 2,
  autoRest: true,
  roundRest: true,
  vibrate: false,
};
db.version(2)
  .stores({})
  .upgrade(async (tx) => {
    await tx.table("settings").update("local", defaults);
  });
db.version(3)
  .stores({ routines: "id,position,program" })
  .upgrade(async (tx) => {
    await tx.table("routines").toCollection().modify({ program: "original" });
    await tx.table("routines").bulkAdd(presets);
    await tx.table("settings").update("local", { schemaVersion: 3 });
  });
db.version(4)
  .stores({
    measurements: "id,localDate,[kind+localDate]",
    photos: "id,localDate,view",
  })
  .upgrade(async (tx) => {
    await tx.table("settings").update("local", { schemaVersion: 4 });
  });
db.on("populate", async () => {
  await db.routines.bulkAdd(
    ["Push", "Pull", "Legs", "Upper", "Lower"].map((name, position) => ({
      program: "original" as const,
      id: name.toLowerCase(),
      name,
      position,
      items: [],
    })),
  );
  await db.routines.bulkAdd(presets);
  await db.settings.add({
    id: "local",
    ...defaults,
    schemaVersion: 4,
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
export async function readDraft() {
  return (await db.workouts.where("state").equals("draft").first()) ?? null;
}
export async function read() {
  const [settings, routines, workouts, cardio] = await db.transaction(
    "r",
    [db.settings, db.routines, db.workouts, db.cardio],
    () =>
      Promise.all([
        db.settings.get("local"),
        db.routines.orderBy("position").toArray(),
        db.workouts.where("state").equals("completed").toArray(),
        db.cardio.toArray(),
      ]),
  );
  const linked = new Map<string, Cardio[]>();
  for (const row of cardio)
    if (row.workoutId) {
      if (!linked.has(row.workoutId)) linked.set(row.workoutId, []);
      linked.get(row.workoutId)!.push(row);
    }
  for (const w of workouts)
    if (w.state === "completed") w.cardio = linked.get(w.id) ?? [];
  if (!settings) throw Error("Missing preferences");
  const program =
    routines.find((r) => r.id === settings.routineId)?.program ?? "original";
  return {
    settings,
    program,
    routines: routines.filter((r) => r.program === program),
    completed: workouts.sort(
      (a, b) =>
        b.localDate.localeCompare(a.localDate) || b.startedAt - a.startedAt,
    ),
    cardio,
  };
}
async function programDays(program: Program) {
  return db.routines.where("program").equals(program).sortBy("position");
}
export function activate(program: Program) {
  return db.transaction("rw", db.settings, db.routines, async () => {
    const [first] = await programDays(program);
    if (!first) throw Error();
    await db.settings.update("local", { routineId: first.id });
  });
}
export function selectRoutine(id: string) {
  return db.transaction("rw", db.settings, db.routines, async () => {
    if (!(await db.routines.get(id))) throw Error();
    await db.settings.update("local", { routineId: id });
  });
}
export function start(routine?: Routine) {
  return db.transaction(
    "rw",
    db.workouts,
    db.settings,
    db.routines,
    async () => {
      if (await db.workouts.where("state").equals("draft").count()) return;
      const settings = await db.settings.get("local");
      if (!settings) throw Error();
      if (routine) {
        routine = await db.routines.get(routine.id);
        if (!routine) throw Error();
        await db.settings.update("local", { routineId: routine.id });
      }
      await db.workouts.add({
        entries: routine ? instantiate(routine, settings.weight) : [],
        id: crypto.randomUUID(),
        name: routine?.name ?? "Custom",
        routineId: routine?.id,
        state: "draft",
        localDate: localDate(),
        startedAt: Date.now(),
      });
    },
  );
}

export const distanceUnit = (distance: Settings["distance"]) =>
  db.settings.update("local", { distance });
export function writeCardio(before?: Cardio, after?: Cardio) {
  return db.transaction("rw", db.cardio, db.workouts, async () => {
    if (!before) {
      if (!after || after.workoutId) throw Error();
      await db.cardio.add(after);
      return;
    }
    const row = await db.cardio.get(before.id);
    if (
      !row ||
      row.revision !== before.revision ||
      row.workoutId !== before.workoutId
    )
      throw Error("Cardio changed");
    if (row.workoutId) {
      const parent = await db.workouts.get(row.workoutId);
      if (!parent || parent.state !== "completed") throw Error();
      await db.workouts.update(parent.id, {
        revision: (parent.revision ?? 0) + 1,
      });
    }
    if (after)
      await db.cardio.put({
        ...after,
        id: row.id,
        workoutId: row.workoutId,
        revision: (row.revision ?? 0) + 1,
      });
    else await db.cardio.delete(row.id);
  });
}
export const customExercises = () => db.exercises.toArray();
export function changeWeeklyGoal(weeklyGoal: number) {
  if (!Number.isSafeInteger(weeklyGoal) || weeklyGoal < 1 || weeklyGoal > 365)
    throw Error("Invalid weekly goal");
  return db.settings.update("local", { weeklyGoal });
}
export const changeUnit = (weight: Unit) =>
  db.settings.update("local", { weight });
export function saveExercise(exercise: Exercise) {
  if (!exercise.name.trim() || exercise.id.startsWith("forge/")) throw Error();
  return db.exercises.put(exercise);
}
// Compare revisions inside the same transaction to reject stale tabs.
export function writeWorkout(before: Workout, after?: Workout) {
  return db.transaction("rw", db.workouts, db.cardio, async () => {
    const current = await db.workouts.get(before.id);
    if (
      !current ||
      current.state !== before.state ||
      current.revision !== before.revision
    )
      throw Error("Session changed");
    if (before.state === "completed")
      await db.cardio.where("workoutId").equals(before.id).delete();
    if (after?.state === "completed") {
      const { cardio = [], ...workout } = after;
      await db.workouts.put(workout);
      await db.cardio.bulkAdd(
        cardio.map((c) => ({
          ...c,
          workoutId: after.id,
          localDate: after.localDate,
          revision: (c.revision ?? 0) + 1,
        })),
      );
    } else if (after) await db.workouts.put(after);
    else await db.workouts.delete(before.id);
  });
}
export function restSettings({
  autoRest,
  roundRest,
  vibrate,
  restSeconds,
  goalRestPresets,
}: Settings) {
  if (
    ![restSeconds, ...goalRestPresets].every(
      (n) => Number.isSafeInteger(n) && n > 0 && n <= 3600,
    )
  )
    throw Error();
  return db.settings.update("local", {
    autoRest,
    roundRest,
    vibrate,
    restSeconds,
    goalRestPresets,
  });
}
export function saveRoutine(r: Routine) {
  return db.transaction("rw", db.routines, async () => {
    if (
      !r.name.trim() ||
      r.items.some(
        (i) =>
          ![i.targetSets, ...i.repRange, i.restSeconds ?? 1].every(
            (n) => Number.isSafeInteger(n) && n > 0,
          ) ||
          i.repRange[1] < i.repRange[0] ||
          i.targetSets > 100 ||
          (i.restSeconds ?? 0) > 3600,
      )
    )
      throw Error();
    const current = await db.routines.get(r.id);
    if (!current && r.position !== -1) throw Error();
    const position =
      current?.position ??
      ((await programDays(r.program)).at(-1)?.position ?? -1) + 1;
    await db.routines.put({ ...r, name: r.name.trim(), position });
  });
}
export function arrange(id: string, dir: -1 | 0 | 1) {
  return db.transaction("rw", db.routines, db.settings, async () => {
    const day = await db.routines.get(id);
    if (!day) throw Error();
    const rows = await programDays(day.program);
    const index = rows.findIndex((r) => r.id === id);
    if (index < 0 || !rows[index + dir]) return;
    if (dir === 0) {
      if (rows.length <= 1) throw Error();
      await db.routines.delete(id);
      rows.splice(index, 1);
      if ((await db.settings.get("local"))?.routineId === id)
        await db.settings.update("local", { routineId: rows[0].id });
    } else {
      rows.splice(index + dir, 0, ...rows.splice(index, 1));
    }
    await db.routines.bulkPut(rows.map((r, position) => ({ ...r, position })));
  });
}

export const getGoals = () => db.goals.toArray();
export const saveGoal = (goal: StrengthGoal) => db.goals.put(goal);
export const preferences = (
  values: Pick<Settings, "favorites" | "rules" | "discomfort">,
) => db.settings.update("local", values);

export const personal = {
  measurements: db.measurements,
  photos: db.photos,
  recovery: db.recovery,
};
export function writeEntry<T extends Measurement | Recovery | ProgressPhoto>(
  table: Table<T, string>,
  before?: T,
  after?: T,
) {
  return db.transaction("rw", table, async () => {
    if (before) {
      const current = await table.get(before.id);
      if (!current || current.revision !== before.revision)
        throw Error("This entry changed. Reopen it to use the latest version.");
    }
    if (!after) {
      if (before) await table.delete(before.id);
      return;
    }
    if (!after.localDate || after.localDate > localDate())
      throw Error("Choose a date through today.");
    if (
      table.name === "recovery" &&
      after.localDate !== before?.localDate &&
      (await table.where("localDate").equals(after.localDate).count())
    )
      throw Error(
        "A check-in already exists for this date. Edit it in history.",
      );
    const row = {
      ...after,
      createdAt: before?.createdAt ?? Date.now(),
      revision: (before?.revision ?? 0) + 1,
    };
    if (before) await table.put(row);
    else await table.add(row);
  });
}
