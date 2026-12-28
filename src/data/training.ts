import type {
  Entry,
  WorkoutSet,
  Settings,
  RestTimer,
  Routine,
  Workout,
  Unit,
} from "./models";
import { newSet, newEntry } from "./session";

export function rounds(sets: WorkoutSet[]) {
  const groups = new Map<string, WorkoutSet[]>();
  for (const s of sets) {
    const key = s.dropGroupId ?? s.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(s);
  }
  return [...groups.values()];
}
export function normalize(sets: WorkoutSet[]) {
  return rounds(sets)
    .flatMap((group) =>
      group.map((s, index) =>
        s.dropGroupId ? { ...s, segmentIndex: index } : s,
      ),
    )
    .map((s, sortOrder) => ({ ...s, sortOrder }));
}
export function cleanGroups(entries: Entry[]) {
  return entries.map((e) =>
    e.supersetGroupId &&
    !entries.some(
      (other) =>
        other.id !== e.id && other.supersetGroupId === e.supersetGroupId,
    )
      ? { ...e, supersetGroupId: undefined }
      : e,
  );
}
export function groupName(entries: Entry[], entry: Entry) {
  const ids = [
    ...new Set(entries.map((e) => e.supersetGroupId).filter(Boolean)),
  ];
  return entry.supersetGroupId
    ? "Superset " + (ids.indexOf(entry.supersetGroupId) + 1)
    : "";
}
export function timer(seconds: number, now = Date.now()): RestTimer {
  return { seconds, startedAt: now, endsAt: now + seconds * 1000 };
}
export function remaining(t: RestTimer, now = Date.now()) {
  return Math.max(0, t.pausedMs ?? t.endsAt - now);
}
export function autoTimer(
  entries: Entry[],
  entry: Entry,
  completed: WorkoutSet,
  settings: Settings,
) {
  if (!settings.autoRest) return;
  const groups = rounds(entry.sets);
  const index = groups.findIndex((group) => group.includes(completed));
  if (index < 0 || !groups[index].every((s) => s.completed)) return;
  if (settings.roundRest && entry.supersetGroupId) {
    const members = entries.filter(
      (e) => e.supersetGroupId === entry.supersetGroupId,
    );
    if (!members.every((e) => rounds(e.sets)[index]?.every((s) => s.completed)))
      return;
  }
  return timer(entry.restSeconds ?? settings.restSeconds);
}
export function targets(sets: WorkoutSet[], id: string, unit: Unit) {
  return rounds(sets).flatMap((group) => {
    const dropGroupId = group[0].dropGroupId ? crypto.randomUUID() : undefined;
    return group.map((s) => ({
      ...newSet(id, s.unit ?? unit, 0),
      type: s.type,
      dropGroupId,
      load: s.load,
      reps: s.reps,
      assistance: s.assistance,
      durationSeconds: s.durationSeconds,
    }));
  });
}
export function instantiate(routine: Routine, unit: Unit) {
  return routine.items.map((item) => {
    const entry = newEntry(item.exercise, unit);
    return {
      ...entry,
      restSeconds: item.restSeconds,
      repRange: item.repRange,
      supersetGroupId: item.supersetGroupId,
      sets: Array.from({ length: item.targetSets }, (_, i) =>
        newSet(entry.id, unit, i),
      ),
    };
  });
}
export function template(
  workout: Workout,
  program: Routine["program"],
): Routine {
  return {
    id: crypto.randomUUID(),
    program,
    name: workout.name,
    position: -1,
    items: (workout.entries ?? []).map((e) => {
      const reps = e.sets
        .map((s) => s.reps ?? s.durationSeconds ?? 0)
        .filter((n) => n > 0);
      const repRange: [number, number] = reps.length
        ? [Math.min(...reps), Math.max(...reps)]
        : [8, 12];
      return {
        exercise: e.exercise,
        exerciseId: e.exercise.id,
        repRange: e.repRange ?? repRange,
        targetSets: Math.max(1, rounds(e.sets).length),
        restSeconds: e.restSeconds,
        supersetGroupId: e.supersetGroupId,
      };
    }),
  };
}
