import type { Routine, Workout } from "./models";
import { rounds } from "./training";

export const programs = {
  original: "Original Split",
  muscle: "Muscle Group Split",
  arnold: "Arnold Split",
};
export type Program = keyof typeof programs;
export const groups = [
  "Chest",
  "Back",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Forearms",
  "Quads",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Abs",
  "Full Body",
];
const legs = ["Quads", "Hamstrings", "Glutes", "Calves"];
function days(program: Program, defs: [string, string[]][]): Routine[] {
  return defs.map(([name, muscles], position) => ({
    id: program + "-" + position,
    program,
    position,
    name,
    muscles,
    items: [],
  }));
}
export const presets = [
  ...days("muscle", [
    ["Chest/Triceps", ["Chest", "Triceps"]],
    ["Back/Biceps", ["Back", "Biceps"]],
    ["Legs", legs],
    ["Shoulders/Abs", ["Shoulders", "Abs"]],
  ]),
  ...days("arnold", [
    ["Chest/Back", ["Chest", "Back"]],
    ["Shoulders/Arms", ["Shoulders", "Biceps", "Triceps"]],
    ["Legs", legs],
  ]),
];

export function primarySets(workouts: Workout[], from: string, to: string) {
  const totals = new Map<string, number>();
  for (const workout of workouts) {
    if (
      workout.state !== "completed" ||
      workout.localDate < from ||
      workout.localDate > to
    )
      continue;
    for (const entry of workout.entries ?? []) {
      const muscle = entry.exercise.primaryMuscle;
      const count = rounds(
        entry.sets.filter((s) => s.completed && s.type !== "warm-up"),
      ).length;
      if (muscle && count)
        totals.set(muscle, (totals.get(muscle) ?? 0) + count);
    }
  }
  return [...totals].sort((a, b) => b[1] - a[1]);
}
