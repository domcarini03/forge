import { normalize, rounds, targets, groupName } from "../data/training";
import { useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  ArrowLeftRight,
  Trash2,
  Check,
  Ellipsis,
  Plus,
} from "lucide-react";
import type { WorkoutSet, Entry, Unit } from "../data/models";
import { describe, newSet, previous, valid } from "../data/session";

type Props = {
  entries: Entry[];
  group: (id: string) => void;
  defaultRest: number;
  entry: Entry;
  unit: Unit;
  prior: ReturnType<typeof previous>;
  first: boolean;
  last: boolean;
  move: (dir: number) => void;
  remove: () => void;
  replace: () => void;
  update: (entry: Entry) => void;
};
export function ExerciseCard({
  entry,
  entries,
  group,
  defaultRest,
  unit,
  prior,
  first,
  last,
  move,
  remove,
  replace,
  update,
}: Props) {
  const [menu, toggle] = useState(false);
  const { exercise: e, sets } = entry;
  const timed = e.mode === "timed",
    assisted = e.mode === "assisted",
    weighted = e.mode === "weighted";
  const loaded = weighted || assisted;
  const change = (next: WorkoutSet[]) =>
    update({
      ...entry,
      sets: normalize(next),
    });
  const groups = rounds(sets);
  return (
    <section className="exercise">
      <div className="flex justify-between items-center">
        <div>
          <small className="text-violet">
            {e.equipment} · {e.primaryMuscle}
          </small>
          <h2>{e.name}</h2>
        </div>
        <button
          aria-label={"Options for " + e.name}
          aria-expanded={menu}
          onClick={() => toggle(!menu)}
        >
          <Ellipsis className="mx-auto" />
        </button>
      </div>
      {entry.supersetGroupId && (
        <strong className="text-violet text-sm">
          {groupName(entries, entry)} · {groups.length} rounds
        </strong>
      )}
      {entry.repRange && (
        <p>
          Target · {entry.repRange.join("–")} {timed ? "seconds" : "reps"}
        </p>
      )}
      {entry.restSeconds && <small>Rest · {entry.restSeconds}s</small>}
      {menu && (
        <div className="grid grid-cols-2 gap-2 mt-3">
          <label>
            Rest (s)
            <input
              type="number"
              min={1}
              max={3600}
              inputMode="numeric"
              placeholder={String(defaultRest)}
              value={entry.restSeconds ?? ""}
              onChange={(ev) =>
                update({
                  ...entry,
                  restSeconds:
                    Math.min(
                      3600,
                      Math.max(0, Math.floor(Number(ev.target.value))),
                    ) || undefined,
                })
              }
            />
          </label>
          <label>
            Superset
            <select
              aria-label="Superset"
              value=""
              onChange={(ev) =>
                group(ev.target.value === "leave" ? "" : ev.target.value)
              }
            >
              <option value="" disabled>
                Group with…
              </option>
              {entry.supersetGroupId && (
                <option value="leave">Leave group</option>
              )}
              {entries.map(
                (other, i) =>
                  other !== entry &&
                  (!entry.supersetGroupId ||
                    entry.supersetGroupId !== other.supersetGroupId) && (
                    <option value={other.id} key={other.id}>
                      {i + 1}. {other.exercise.name} {groupName(entries, other)}
                    </option>
                  ),
              )}
            </select>
          </label>
        </div>
      )}
      {menu && (
        <div className="tools">
          <button disabled={first} onClick={() => move(-1)}>
            <ArrowUp />
            Up
          </button>
          <button disabled={last} onClick={() => move(1)}>
            <ArrowDown />
            Down
          </button>
          <button onClick={replace}>
            <ArrowLeftRight />
            Replace
          </button>
          <button className="text-orange" onClick={remove}>
            <Trash2 />
            Remove
          </button>
        </div>
      )}
      {e.equipment === "Dumbbell" && weighted && (
        <small>
          Enter weight per dumbbell · {e.pair ? "2 dumbbells" : "1 dumbbell"}{" "}
          per rep
        </small>
      )}
      {prior && (
        <div className="prior">
          <small>Previous · {prior.date}</small>
          <p>{prior.sets.map(describe).join(" / ")}</p>
          <button
            className="link"
            onClick={() =>
              change([
                ...sets.filter(
                  (s) =>
                    s.dropGroupId ||
                    s.completed ||
                    s.reps !== undefined ||
                    s.load !== undefined ||
                    s.assistance !== undefined ||
                    s.durationSeconds !== undefined ||
                    s.rpe !== undefined,
                ),
                ...targets(prior.sets, entry.id, unit),
              ])
            }
          >
            Copy targets
          </button>
        </div>
      )}
      {sets.map((s, index) => {
        const round = groups.findIndex((g) => g.includes(s));
        const segment = s.segmentIndex ?? 0;
        function addSegment() {
          const next = sets.slice();
          next.splice(index + 1, 0, {
            ...newSet(entry.id, s.unit ?? unit, 0),
            type: "drop",
            dropGroupId: s.dropGroupId,
          });
          change(next);
        }
        function patch(p: Partial<WorkoutSet>) {
          const next = { ...s, ...p };
          if (!valid(e, next)) {
            next.completed = false;
            next.completedAt = undefined;
          }
          change(sets.map((row) => (row === s ? next : row)));
        }
        function field(
          name: "load" | "assistance" | "durationSeconds" | "reps" | "rpe",
          label: string,
        ) {
          const integer = name === "reps" || name === "durationSeconds";
          return (
            <label>
              {label}
              <input
                type="number"
                inputMode={integer ? "numeric" : "decimal"}
                min={integer || name === "rpe" ? 1 : 0}
                max={name === "rpe" ? 10 : undefined}
                step={integer ? 1 : "any"}
                placeholder="–"
                value={s[name] ?? ""}
                onFocus={(ev) => ev.target.select()}
                onChange={(ev) =>
                  patch({
                    [name]:
                      ev.target.value === ""
                        ? undefined
                        : Number(ev.target.value),
                  })
                }
              />
            </label>
          );
        }
        return (
          <div className="set" key={s.id}>
            <div className="flex items-center gap-2">
              <strong className="text-sm">
                {entry.supersetGroupId ? "Round" : "Set"} {round + 1}
                {s.dropGroupId ? "." + (segment + 1) : ""}
              </strong>
              <select
                aria-label="Set type"
                disabled={segment > 0}
                value={s.type}
                onChange={(ev) => {
                  const type = ev.target.value as WorkoutSet["type"];
                  if (type === "drop") {
                    const dropGroupId = crypto.randomUUID();
                    const next = sets.slice();
                    next.splice(
                      index,
                      1,
                      { ...s, type, dropGroupId },
                      {
                        ...newSet(entry.id, s.unit ?? unit, 0),
                        type,
                        dropGroupId,
                      },
                    );
                    change(next);
                  } else if (s.dropGroupId) {
                    if (confirm("Split these segments into separate sets?"))
                      change(
                        sets.map((x) =>
                          x.dropGroupId === s.dropGroupId
                            ? {
                                ...x,
                                type,
                                dropGroupId: undefined,
                                segmentIndex: undefined,
                              }
                            : x,
                        ),
                      );
                  } else patch({ type });
                }}
              >
                <option value="working">Working</option>
                <option value="warm-up">Warm-up</option>
                <option value="failure">Failure</option>
                {weighted && <option value="drop">Drop set</option>}
              </select>
              {loaded && (
                <select
                  aria-label="Weight unit"
                  value={s.unit}
                  onChange={(ev) => patch({ unit: ev.target.value as Unit })}
                >
                  <option>lb</option>
                  <option>kg</option>
                </select>
              )}
              <button
                className="ml-auto text-muted"
                aria-label={"Delete set " + (index + 1)}
                onClick={() =>
                  confirm("Delete this set?") &&
                  change(sets.filter((row) => row !== s))
                }
              >
                <Trash2 size={17} className="mx-auto" />
              </button>
            </div>
            <div className="fields">
              {loaded &&
                field(
                  assisted ? "assistance" : "load",
                  assisted ? "Assist" : "Weight",
                )}
              {timed
                ? field("durationSeconds", "Seconds")
                : field("reps", "Reps")}
              {field("rpe", "RPE")}
              <button
                className="check"
                aria-label={"Complete set " + (index + 1)}
                aria-pressed={s.completed}
                onClick={() =>
                  valid(e, s)
                    ? patch({
                        completed: !s.completed,
                        completedAt: s.completed ? undefined : Date.now(),
                      })
                    : alert(
                        "Enter positive whole reps or seconds, a nonnegative weight or assistance if shown, and optional RPE from 1 to 10.",
                      )
                }
              >
                <Check />
              </button>
            </div>
            {s.dropGroupId && groups[round].at(-1) === s && (
              <button className="link" onClick={addSegment}>
                + Add drop segment
              </button>
            )}
          </div>
        );
      })}
      <button
        className="link mt-2 gap-1 w-full justify-center"
        onClick={() =>
          change([
            ...sets,
            newSet(entry.id, sets.at(-1)?.unit ?? unit, sets.length),
          ])
        }
      >
        <Plus size={18} />
        Add set
      </button>
    </section>
  );
}
