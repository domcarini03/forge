import assert from "node:assert/strict";
import { registerHooks } from "node:module";
const hooks = registerHooks({
  resolve(path, context, next) {
    return next(
      path.startsWith("./") && !path.endsWith(".ts") ? path + ".ts" : path,
      context,
    );
  },
});
const { analyze, suggest, estimate, muscles, progress, variant } =
  await import("../src/data/analytics.ts");
hooks.deregister();
const exercise = {
  id: "x",
  mode: "weighted",
  equipment: "Dumbbell",
  pair: true,
  primaryMuscle: "Chest",
  secondaryMuscles: ["Arms", "Arms"],
};
const set = {
  id: "first",
  completed: true,
  type: "working",
  load: 25,
  unit: "lb",
  reps: 8,
};
const workout = (n, sets = [set]) => ({
  id: String(n),
  state: "completed",
  localDate: "2026-01-01",
  startedAt: n,
  entries: [{ exercise, sets }],
});
const a = workout(1),
  b = workout(2, [{ ...set, reps: 10 }]),
  c = workout(3, [{ ...set, load: 30 }]);
const labels = (history) => analyze(history, "lb").records.map((r) => r.label);
assert.deepEqual(labels([c, b, a]), ["Weight PR", "Rep PR", "Baseline"]);
assert.deepEqual(labels([b, a]), ["Rep PR", "Baseline"]);
assert.deepEqual(labels([workout(1, [{ ...set, reps: 12 }]), b]), ["Baseline"]);
assert.deepEqual(labels([]), []);
const { lifts } = analyze([a, b], "lb");
const rule = { reps: 8, step: 2.5, unit: "lb" };
const settings = { weight: "lb", rules: { [variant(exercise)]: rule } };
assert.equal(suggest(lifts, settings), 27.5);
assert.equal(suggest(lifts.slice(1), settings), undefined);
assert.equal(suggest(lifts, { ...settings, discomfort: true }), undefined);
rule.ceiling = 9;
assert.equal(suggest(lifts, settings), undefined);
assert.equal(set.rpe, undefined);
assert.equal(estimate(lifts[1]), 25 * (1 + 10 / 30));
assert.equal(
  progress(
    { exerciseId: "x", targetLoad: 50, targetReps: 10, unit: "lb" },
    lifts,
    "lb",
  ).percent,
  50,
);
const d = workout(4, [
  { ...set, dropGroupId: "g", type: "drop" },
  {
    ...set,
    id: "second",
    load: 10,
    unit: "kg",
    dropGroupId: "g",
    type: "drop",
  },
  { ...set, type: "warm-up" },
  { ...set, completed: false },
]);
for (const mode of ["assisted", "bodyweight", "timed"])
  d.entries.push({
    exercise: { ...exercise, id: mode, mode },
    supersetGroupId: "s",
    sets: [{ ...set, load: undefined, assistance: 10, durationSeconds: 20 }],
  });
const rows = analyze([d, { ...a, state: "draft" }], "kg").lifts;
assert.equal(rows.length, 4);
assert.equal(estimate(rows[0]), 0);
const g = muscles(rows)[0][1];
assert.equal(g.volume, 400 * 0.45359237 + 160);
assert.equal(g.days.size, 1);
assert.equal(muscles(rows, true)[0][1].sets, 4);
assert.equal(muscles(rows, true)[0][1].volume, 0);
console.log(
  "Strength calculations, PR revisions, goals, suggestions and grouped sets passed",
);
