import { useState, useEffect, useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  analyze,
  estimate,
  fmt,
  muscles,
  progress,
  suggest,
  variant,
  type Lift,
  type RecordEvent,
} from "../data/analytics";
import type { Settings, StrengthGoal, Exercise } from "../data/models";
import { duration, describe } from "../data/session";
import {
  localDate,
  getGoals,
  saveGoal,
  preferences,
  customExercises,
} from "../data/store";
import { library } from "../data/library";
import "./progress.css";

type Props = {
  stats: ReturnType<typeof analyze>;
  settings: Settings;
  today: Date;
  save: (action: () => PromiseLike<unknown>, after?: () => void) => void;
};
const total = (rows: Lift[]) => rows.reduce((n, l) => n + l.volume, 0);
const date = (l: Lift) => l.workout.localDate;
function mark(l: Lift) {
  const s = l.sets[0];
  return describe({ ...s, type: "working", rpe: undefined });
}
export function RecordList({
  events,
  fallback,
}: {
  events: RecordEvent[];
  fallback?: string;
}) {
  return events.length ? (
    <div className="awards">
      {events.map(({ lift: l, label }) => (
        <div key={l.sets[0].id}>
          <b className={label === "Baseline" ? "text-violet" : "text-lime"}>
            {label}
          </b>{" "}
          · {l.exercise.name}
          <small>
            {mark(l)} · {date(l)}
          </small>
        </div>
      ))}
    </div>
  ) : fallback ? (
    <small>{fallback}</small>
  ) : null;
}
export function Chart({
  points,
  unit,
  scaleMax,
  format = fmt,
}: {
  scaleMax?: number;
  format?: (n: number) => string;
  points: { label: string; value: number }[];
  unit: string;
}) {
  const [pick, set] = useState<number>();
  const [offset, page] = useState(0);
  const end = Math.max(1, points.length - offset);
  const begin = Math.max(0, end - 60);
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (rail.current) rail.current.scrollLeft = rail.current.scrollWidth;
    set(undefined);
  }, [points.length, unit, offset]);
  useEffect(() => page(0), [points.length, unit]);
  const max = scaleMax ?? points.reduce((n, p) => Math.max(n, p.value), 0);
  const i = pick !== undefined && points[pick] ? pick : end - 1;
  if (!points.length) return <p>No comparable sets in this range.</p>;
  return (
    <div>
      <small aria-live="polite">
        {points[i].label} ·{" "}
        <b className="text-violet">
          {format(points[i].value)}{" "}
          {unit === "workouts" && points[i].value === 1 ? "workout" : unit}
        </b>
      </small>
      <div className="plot" ref={rail}>
        {points.slice(begin, end).map(({ label, value }, j) => (
          <button
            key={j}
            aria-label={label + " " + format(value) + " " + unit}
            aria-pressed={i === begin + j}
            onClick={() => set(begin + j)}
          >
            <i style={{ height: (max ? (90 * value) / max : 0) + 2 }} />
            {label.slice(5, 10) || label}
          </button>
        ))}
      </div>
      {points.length > 60 && (
        <div className="ranges">
          <button disabled={!begin} onClick={() => page(offset + 60)}>
            Earlier
          </button>
          <button
            disabled={!offset}
            onClick={() => page(Math.max(0, offset - 60))}
          >
            Later
          </button>
        </div>
      )}
      {points.length === 1 && <small>One data point in this range.</small>}
    </div>
  );
}
export function start(d: string, monthly = false) {
  if (monthly) return d.slice(0, 7) + "-01";
  const t = new Date(d + "T12:00:00");
  t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  return localDate(t);
}
export function Progress({ stats, settings, today, save }: Props) {
  const [range, setRange] = useState(30),
    [monthly, setMonthly] = useState(false),
    [week, setWeek] = useState(0);
  const [frequency, showCount] = useState(false);
  const [query, search] = useState(""),
    [selected, select] = useState("");
  const unit = settings.weight,
    end = localDate(today),
    from = new Date(today);
  from.setDate(from.getDate() - range + 1);
  const since = range ? localDate(from) : "";
  const inside = (l: Lift) => date(l) >= since && date(l) <= end;
  const rows = stats.lifts.filter(inside),
    sessions = [...new Set(rows.map((l) => l.workout))];
  const timed = sessions.filter((w) => w.finishedAt !== undefined);
  const events = stats.records.filter(
    (r) => inside(r.lift) && r.label !== "Baseline",
  );
  const buckets = new Map<string, number>();
  const weeks = new Map<string, number>();
  for (const w of sessions)
    weeks.set(start(w.localDate), (weeks.get(start(w.localDate)) ?? 0) + 1);
  if (frequency)
    for (const w of sessions) {
      const key = start(w.localDate, monthly);
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
  else
    for (const l of rows) {
      const k = start(date(l), monthly);
      buckets.set(k, (buckets.get(k) ?? 0) + l.volume);
    }
  const firstDay = since || sessions[0]?.localDate || end;
  const weekCount =
    1 +
    Math.round(
      (Date.parse(start(end)) - Date.parse(start(firstDay))) / 604800000,
    );
  const cursor = new Date(start(firstDay, monthly) + "T12:00:00");
  const points = [];
  while (rows.length && localDate(cursor) <= end) {
    const k = localDate(cursor);
    points.push({
      label: monthly ? k.slice(0, 7) : k,
      value: buckets.get(k) ?? 0,
    });
    if (monthly) cursor.setMonth(cursor.getMonth() + 1);
    else cursor.setDate(cursor.getDate() + 7);
  }
  const monday = new Date(start(end) + "T12:00:00");
  monday.setDate(monday.getDate() - 7 * week);
  const next = new Date(monday);
  next.setDate(next.getDate() + 7);
  const weekly = stats.lifts.filter(
    (l) =>
      date(l) >= localDate(monday) &&
      date(l) < localDate(next) &&
      date(l) <= end,
  );
  const primary = muscles(weekly),
    secondary = muscles(weekly, true);
  const catalog = new Map(
    stats.lifts.map((l) => [variant(l.exercise), l.exercise]),
  );
  const favorites = settings.favorites ?? [];
  const term = query.trim().toLowerCase();
  const matches = new Set(
    stats.lifts
      .filter((l) => l.exercise.name.toLowerCase().includes(term))
      .map((l) => variant(l.exercise)),
  );
  const options = [...catalog]
    .filter(([k]) => matches.has(k))
    .sort(
      ([a], [b]) =>
        Number(favorites.includes(b)) - Number(favorites.includes(a)),
    );
  const key = options.find(([k]) => k === selected)?.[0] ?? options[0]?.[0];
  const exercise = catalog.get(key);
  const favorite = favorites.includes(key);
  return (
    <div className="analytics">
      <section>
        <h2>Strength overview</h2>
        <div className="ranges">
          {[7, 30, 90, 365, 0].map((n) => (
            <button
              key={n}
              aria-pressed={range === n}
              onClick={() => setRange(n)}
            >
              {n === 365 ? "1Y" : n ? n + "D" : "All"}
            </button>
          ))}
        </div>
        <div className="metrics">
          {[
            ["Volume", fmt(total(rows)) + " " + unit],
            ["Working sets", rows.length],
            ["Workouts", sessions.length],
            ["Training days", new Set(sessions.map((w) => w.localDate)).size],
            [
              "Avg. duration",
              timed.length
                ? duration(
                    timed.reduce((n, w) => n + w.finishedAt! - w.startedAt, 0) /
                      timed.length,
                  )
                : "—",
            ],
            ["New PRs", events.length],
          ].map(([label, value]) => (
            <div key={label}>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        {rows.length ? (
          <>
            <p>
              {
                [...weeks.values()].filter((n) => n >= settings.weeklyGoal)
                  .length
              }{" "}
              of {weekCount} calendar weeks met your {settings.weeklyGoal}
              -workout goal within this range.
            </p>
            <select
              aria-label="Strength metric"
              value={frequency ? "Workouts" : "Volume"}
              onChange={(e) => showCount(e.target.value === "Workouts")}
            >
              <option>Volume</option>
              <option>Workouts</option>
            </select>
            <div className="ranges">
              {["Weekly", "Monthly"].map((x, i) => (
                <button
                  key={x}
                  aria-pressed={monthly === !!i}
                  onClick={() => setMonthly(!!i)}
                >
                  {x} {frequency ? "workouts" : "volume"}
                </button>
              ))}
            </div>
            <Chart
              key={String(monthly) + range}
              points={points}
              unit={frequency ? "workouts" : unit}
            />
          </>
        ) : (
          <p>Complete a working set or choose a longer range to see trends.</p>
        )}
      </section>
      <section>
        <h2>Exercise progress</h2>
        {catalog.size ? (
          <>
            <input
              type="search"
              aria-label="Search logged exercises"
              placeholder="Search logged exercises"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {exercise ? (
              <>
                <select
                  aria-label="Logged exercise"
                  value={key}
                  onChange={(e) => select(e.target.value)}
                >
                  {options.map(([k, e]) => (
                    <option key={k} value={k}>
                      {favorites.includes(k) ? "★ " : ""}
                      {e.name} · {e.equipment}
                    </option>
                  ))}
                </select>
                <button
                  aria-pressed={favorite}
                  onClick={() =>
                    save(
                      () =>
                        preferences({
                          favorites: favorite
                            ? favorites.filter((f) => f !== key)
                            : [key, ...favorites],
                        }),
                      () => select(key),
                    )
                  }
                >
                  {favorite ? "★ Favorite" : "☆ Favorite"}
                </button>
                <Detail
                  key={key}
                  {...{ settings, save, exercise }}
                  rows={rows.filter((l) => variant(l.exercise) === key)}
                  all={stats.lifts.filter((l) => variant(l.exercise) === key)}
                  best={stats.reps.filter((l) => variant(l.exercise) === key)}
                />
              </>
            ) : (
              <p>No matching exercise. Try another name.</p>
            )}
          </>
        ) : (
          <p>Log a working set to unlock exercise charts and favorites.</p>
        )}
      </section>
      <section>
        <h2>Personal records</h2>
        <RecordList
          events={events}
          fallback="Your first session sets a baseline. Beat it to earn a PR."
        />
      </section>
      <section>
        <h2>Muscle groups {week ? "" : "this week"}</h2>
        <div className="flex items-center justify-between">
          <button aria-label="Previous week" onClick={() => setWeek(week + 1)}>
            ‹
          </button>
          Week of {localDate(monday)}
          <button
            aria-label="Next week"
            disabled={!week}
            onClick={() => setWeek(week - 1)}
          >
            ›
          </button>
        </div>
        <small>Primary · sets, distinct days and volume</small>
        {primary.length ? (
          primary.map(([m, g]) => (
            <div key={m}>
              <b>{m}</b>
              <small>
                {g.sets} {g.sets === 1 ? "set" : "sets"} · {g.days.size}d ·{" "}
                {fmt(g.volume)} {unit}
              </small>
              <div className="track">
                <i style={{ width: (g.sets / weekly.length) * 100 + "%" }} />
              </div>
            </div>
          ))
        ) : (
          <p>Complete a working set to see it here.</p>
        )}
        {secondary.length > 0 && (
          <details>
            <summary>Secondary involvement</summary>
            <p>Indirect sets only. Excluded from totals.</p>
            {secondary.map(([m, g]) => (
              <small key={m}>
                {m} · {g.sets} sets · {g.days.size}d
              </small>
            ))}
          </details>
        )}
      </section>
      <Goals {...{ settings, stats, save }} />
    </div>
  );
}
function Detail({
  rows,
  all,
  best,
  exercise,
  settings,
  save,
}: Pick<Props, "settings" | "save"> & {
  rows: Lift[];
  all: Lift[];
  best: Lift[];
  exercise: Exercise;
}) {
  const unit = settings.weight,
    weighted = exercise.mode === "weighted",
    key = variant(exercise);
  const choices = weighted
    ? ["Weight", "Volume", "Reps", "Sets", "Estimated 1RM"]
    : exercise.mode === "timed"
      ? ["Seconds", "Sets"]
      : ["Reps", "Sets"];
  const [metric, set] = useState(choices[0]);
  const heavy = rows
    .slice()
    .sort((a, b) => b.load! - a.load! || b.reps - a.reps)[0];
  const grouped = new Map<string, Lift[]>();
  for (const l of rows) {
    const id = l.workout.id;
    if (!grouped.has(id)) grouped.set(id, []);
    grouped.get(id)!.push(l);
  }
  const sessions = [...grouped.values()];
  const points = sessions
    .map((group) => {
      const value =
        metric === "Sets"
          ? group.length
          : metric === "Volume"
            ? total(group)
            : Math.max(
                ...group.map((l) =>
                  metric === "Estimated 1RM"
                    ? estimate(l)
                    : metric === "Weight"
                      ? l.load!
                      : metric === "Seconds"
                        ? l.seconds
                        : l.reps,
                ),
              );
      return { label: date(group[0]) + " · " + group[0].workout.name, value };
    })
    .filter((p) => metric !== "Estimated 1RM" || p.value);
  const rule = settings.rules?.[key],
    next = suggest(all, settings);
  return (
    <>
      {exercise.pair && <small>Per dumbbell · volume counts both</small>}
      {weighted && heavy && (
        <b className="text-violet">
          Heaviest · {mark(heavy)} · {date(heavy)}
        </b>
      )}
      <select
        aria-label="Chart metric"
        value={metric}
        onChange={(e) => set(e.target.value)}
      >
        {choices.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <Chart
        points={points}
        unit={
          ["Reps", "Sets", "Seconds"].includes(metric)
            ? metric.toLowerCase()
            : unit
        }
      />
      {metric === "Estimated 1RM" && (
        <p>
          Epley estimate · 1 rep uses actual weight. For 2–10 reps, weight × (1
          + reps / 30). Excludes drops. For reference only.
        </p>
      )}
      {exercise.mode === "assisted" && (
        <p>Reps across assistance levels. Compare matching assistance below.</p>
      )}
      {best.length > 0 && (
        <details>
          <summary>Rep bests · all time</summary>
          {best.map((l) => (
            <small key={l.sets[0].id}>
              {mark(l)} · {date(l)}
            </small>
          ))}
        </details>
      )}
      <details>
        <summary>Session history ({sessions.length})</summary>
        {sessions.reverse().map((g) => (
          <div className="mb-3" key={g[0].workout.id}>
            <b>
              {date(g[0])} · {g.length} sets
            </b>
            {weighted && (
              <small>
                {fmt(total(g))} {unit} volume
              </small>
            )}
            {g.map((l) => (
              <small key={l.sets[0].id}>
                {l.superSet ? "Superset · " : ""}
                {l.sets.map(describe).join(" → ")}
              </small>
            ))}
          </div>
        ))}
      </details>
      {weighted && (
        <details open={!!rule}>
          <summary>Progression suggestions</summary>
          <p>
            Use the last two sessions at the same weight and set count. Targets
            never change automatically.
          </p>
          <button
            aria-pressed={!!settings.discomfort}
            onClick={() =>
              save(() => preferences({ discomfort: !settings.discomfort }))
            }
          >
            {settings.discomfort
              ? "Discomfort flagged · resume all"
              : "Flag discomfort · pause all"}
          </button>
          <form
            key={JSON.stringify(rule) + unit}
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              save(() =>
                preferences({
                  rules: {
                    ...settings.rules,
                    [key]: {
                      unit,
                      reps: Number(data.get("reps")),
                      step: Number(data.get("step")),
                      ceiling: Number(data.get("ceiling")) || undefined,
                    },
                  },
                }),
              );
            }}
          >
            <label>
              Target reps per set
              <input
                name="reps"
                type="number"
                inputMode="numeric"
                required
                min="1"
                defaultValue={rule?.reps}
              />
            </label>
            <label>
              Smallest increase ({unit})
              <input
                name="step"
                required
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                defaultValue={rule?.unit === unit ? rule.step : undefined}
              />
            </label>
            <label>
              Optional RPE ceiling
              <input
                name="ceiling"
                type="number"
                inputMode="decimal"
                min="1"
                max="10"
                step="0.5"
                defaultValue={rule?.ceiling}
              />
            </label>
            <small>
              With a ceiling, every set needs a logged RPE below it.
            </small>
            <button>{rule ? "Update rule" : "Enable suggestions"}</button>
          </form>
          {rule && (
            <>
              <button
                onClick={() => {
                  const rules = { ...settings.rules };
                  delete rules[key];
                  save(() => preferences({ rules }));
                }}
              >
                Disable suggestions
              </button>
              {settings.discomfort ? (
                <p>All suggestions paused.</p>
              ) : next ? (
                <p className="text-lime">
                  Consider {fmt(next)} {unit}. Both sessions met {rule.reps}{" "}
                  reps on every set at {fmt(all[all.length - 1].load!)} {unit}
                  {rule.ceiling ? " below RPE " + rule.ceiling : ""}. Increase
                  by {rule.step} {rule.unit}.
                </p>
              ) : (
                <p>
                  No increase suggested. Both sessions must meet the saved rule
                  with comparable regular working sets.
                </p>
              )}
            </>
          )}
        </details>
      )}
    </>
  );
}
function Goals({
  stats,
  settings,
  save,
}: Pick<Props, "stats" | "settings" | "save">) {
  const goals = useLiveQuery(getGoals) ?? [],
    custom = useLiveQuery(customExercises) ?? [];
  const [editing, edit] = useState<StrengthGoal>(),
    [archived, toggle] = useState(false);
  const exercises = new Map(
    [...stats.lifts.map((l) => l.exercise), ...library, ...custom]
      .filter((e) => e.mode === "weighted")
      .map((e) => [variant(e), e]),
  );
  const unit = editing?.unit ?? settings.weight;
  const list = goals.filter((g) => g.archived === archived);
  const lookup = (g: StrengthGoal) =>
    g.variant ?? [...exercises].find(([, e]) => e.id === g.exerciseId)?.[0];
  return (
    <section>
      <h2>Strength goals</h2>
      <small>
        All-time best at or above the target reps. Enter paired weights per
        dumbbell.
      </small>
      <button aria-pressed={archived} onClick={() => toggle(!archived)}>
        {archived ? "View active" : "View archived"}
      </button>
      {!list.length && (
        <p>
          {archived
            ? "No archived goals."
            : "Set your first weight and rep target below."}
        </p>
      )}
      {list.map((g) => {
        const { best, percent } = progress(g, stats.lifts, g.unit);
        return (
          <div key={g.id}>
            <b>
              {exercises.get(lookup(g) ?? "")?.name} · {g.targetLoad} {g.unit} ×{" "}
              {g.targetReps}
            </b>
            <small>
              {best ? mark(best) : "No qualifying set"} · {percent}%{" "}
              {g.targetDate && " · " + g.targetDate}
            </small>
            <div className="track">
              <i
                style={{
                  width: percent + "%",
                  background: percent === 100 ? "var(--color-lime)" : undefined,
                }}
              />
            </div>
            <button onClick={() => edit(g)}>Edit goal</button>{" "}
            <button
              onClick={() =>
                save(
                  () => saveGoal({ ...g, archived: !archived }),
                  () => edit(undefined),
                )
              }
            >
              {archived ? "Restore" : "Archive"}
            </button>
          </div>
        );
      })}
      <form
        key={editing?.id ?? "new"}
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget,
            data = new FormData(form),
            key = String(data.get("exercise"));
          save(
            () =>
              saveGoal({
                id: editing?.id ?? crypto.randomUUID(),
                exerciseId: exercises.get(key)!.id,
                variant: key,
                targetLoad: Number(data.get("load")),
                unit,
                targetReps: Number(data.get("count")),
                targetDate: String(data.get("date")) || undefined,
                archived: editing?.archived ?? false,
              }),
            () => {
              form.reset();
              toggle(editing?.archived ?? false);
              edit(undefined);
            },
          );
        }}
      >
        <label>
          Goal exercise
          <select
            required
            name="exercise"
            defaultValue={editing ? lookup(editing) : ""}
          >
            <option value="">Choose a weighted exercise</option>
            {[...exercises]
              .sort((a, b) => a[1].name.localeCompare(b[1].name))
              .map(([k, e]) => (
                <option key={k} value={k}>
                  {e.name} · {e.equipment}
                </option>
              ))}
          </select>
        </label>
        <label>
          Target weight ({unit})
          <input
            required
            type="number"
            inputMode="decimal"
            name="load"
            min="0.01"
            step="0.01"
            defaultValue={editing?.targetLoad}
          />
        </label>
        <label>
          Target reps
          <input
            required
            type="number"
            inputMode="numeric"
            name="count"
            min="1"
            defaultValue={editing?.targetReps}
          />
        </label>
        <label>
          Optional target date
          <input type="date" name="date" defaultValue={editing?.targetDate} />
        </label>
        <button>{editing ? "Save goal" : "Add goal"}</button>
        {editing && (
          <button type="button" onClick={() => edit(undefined)}>
            Cancel
          </button>
        )}
      </form>
    </section>
  );
}
