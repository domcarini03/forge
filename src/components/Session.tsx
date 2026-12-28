import { useEffect, useRef, useState } from "react";
import { Clock3, Plus } from "lucide-react";
import { writeWorkout, localDate } from "../data/store";
import type { Workout, Unit, Entry } from "../data/models";
import {
  describe,
  duration,
  newEntry,
  previous,
  valid,
  volume,
} from "../data/session";
import { Library } from "./Library";
import { ExerciseCard } from "./ExerciseCard";

function Elapsed({ start }: { start: number }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <span className="flex items-center gap-2">
      <Clock3 size={17} />
      {duration(now - start)}
    </span>
  );
}
type Props = {
  workout: Workout;
  unit: Unit;
  history: Workout[];
  exit: (id?: string) => void;
};
export function Session({ workout, unit, history, exit }: Props) {
  const [session, set] = useState(workout);
  const [editing, edit] = useState(workout.state === "draft");
  const [picker, pick] = useState<number>();
  const [busy, lock] = useState(false);
  const [error, fail] = useState("");
  const [pending, saving] = useState(0);
  const queue = useRef(Promise.resolve());
  const persisted = useRef(workout);
  const draft = session.state === "draft",
    entries = session.entries ?? [];
  const sets = entries.flatMap((e) => e.sets),
    count = sets.filter((s) => s.completed).length;
  const warning =
    "Save failed. Check storage or another open tab before retrying.";
  function update(patch: Partial<Workout>) {
    const next = { ...session, ...patch };
    set(next);
    if (!draft) return;
    saving((n) => n + 1);
    queue.current = queue.current.then(async () => {
      const revised = {
        ...next,
        revision: (persisted.current.revision ?? 0) + 1,
      };
      try {
        await writeWorkout(persisted.current, revised);
        persisted.current = revised;
        fail("");
      } catch {
        fail(warning);
      } finally {
        saving((n) => n - 1);
      }
    });
  }
  function replace(index: number, entry: Entry) {
    const next = entries.slice();
    next[index] = entry;
    update({ entries: next });
  }
  async function commit(remove = false) {
    if (busy) return;
    let result: Workout | undefined;
    if (remove) {
      if (
        !confirm(
          draft
            ? "Discard this workout draft?"
            : "Delete this workout and all its sets?",
        )
      )
        return;
    } else {
      if (
        !session.name.trim() ||
        !session.localDate ||
        session.localDate > localDate()
      )
        return fail("Enter a workout name and a valid date through today.");
      if (
        !count ||
        entries.some((e) =>
          e.sets.some((s) => s.completed && !valid(e.exercise, s)),
        )
      )
        return fail("Complete at least one valid set using the check button.");
      if (
        count !== sets.length &&
        !confirm("Discard " + (sets.length - count) + " incomplete sets?")
      )
        return;
      if (!draft && !confirm("Save changes to this completed workout?")) return;
      result = {
        ...session,
        name: session.name.trim(),
        state: "completed",
        finishedAt: session.finishedAt ?? Date.now(),
        entries: entries
          .map((e) => ({ ...e, sets: e.sets.filter((s) => s.completed) }))
          .filter((e) => e.sets.length),
      };
    }
    lock(true);
    await queue.current;
    try {
      if (result) result.revision = (persisted.current.revision ?? 0) + 1;
      await writeWorkout(persisted.current, result);
      if (result) {
        persisted.current = result;
        set(result);
        edit(false);
      }
      fail("");
      exit(result?.id);
    } catch {
      fail(warning);
    } finally {
      lock(false);
    }
  }
  const message = error && (
    <p role="alert" className="text-orange">
      {error}
    </p>
  );
  if (!editing)
    return (
      <div className="session">
        <button className="link" onClick={() => exit()}>
          ← All sessions
        </button>
        <section className="grid gap-3">
          <label>Workout summary · {session.localDate}</label>
          <h2>{session.name}</h2>
          <div className="stats">
            <div>
              <small>Duration</small>
              {duration(
                (session.finishedAt ?? session.startedAt) - session.startedAt,
              )}
            </div>
            <div>
              <small>Sets</small>
              {count}
            </div>
            <div>
              <small>Volume</small>
              {volume(entries, unit)}
            </div>
          </div>
          <p>
            Volume counts weighted working and failure sets, excluding warm-ups.
          </p>
          {session.notes && (
            <div className="whitespace-pre-wrap">{session.notes}</div>
          )}
        </section>
        {entries.map(({ id, exercise, sets }) => (
          <section key={id}>
            <h2>{exercise.name}</h2>
            <small>
              {exercise.equipment}
              {exercise.equipment === "Dumbbell" && exercise.mode === "weighted"
                ? " · per dumbbell × " + (exercise.pair ? 2 : 1)
                : ""}
            </small>
            {sets.map((s, i) => (
              <div className="py-2 text-sm" key={s.id}>
                Set {i + 1} · {describe(s)}
              </div>
            ))}
          </section>
        ))}
        {message}
        <button
          className="secondary"
          onClick={() => {
            edit(true);
            window.scrollTo(0, 0);
          }}
        >
          Edit workout
        </button>
        <button
          disabled={busy}
          className="text-orange"
          onClick={() => commit(true)}
        >
          Delete workout
        </button>
      </div>
    );

  return (
    <fieldset className="session" disabled={busy}>
      <div className="sessionBar">
        <div className="flex justify-between items-center">
          <div>
            <small>
              {draft
                ? pending
                  ? "Saving…"
                  : error
                    ? "Draft"
                    : "Saved draft"
                : "Editing history"}
            </small>
            {draft ? <Elapsed start={session.startedAt} /> : session.localDate}
          </div>
          <button className="primary" onClick={() => commit()}>
            {draft ? "Finish" : "Save changes"}
          </button>
        </div>
        {message}
      </div>
      <section>
        <h2>{session.name || "Workout"}</h2>
        <p>
          {count} completed · {volume(entries, unit)} volume
        </p>
        <details>
          <summary>Session details & notes</summary>
          <label>
            Workout name
            <input
              value={session.name}
              maxLength={60}
              onChange={(ev) => update({ name: ev.target.value })}
            />
          </label>
          <label>
            Workout date
            <input
              type="date"
              max={localDate()}
              value={session.localDate}
              onChange={(ev) => update({ localDate: ev.target.value })}
            />
          </label>
          <label>
            Notes
            <textarea
              value={session.notes ?? ""}
              onChange={(ev) => update({ notes: ev.target.value })}
            />
          </label>
        </details>
        <p>
          RPE is optional. 1 is very easy, 10 is maximum effort. Tap ✓ to
          complete a set.
        </p>
      </section>
      {entries.map((entry, i) => (
        <ExerciseCard
          key={entry.id}
          entry={entry}
          unit={unit}
          prior={previous(history, session, entry.exercise)}
          first={!i}
          last={i === entries.length - 1}
          update={(e) => replace(i, e)}
          move={(dir) => {
            const next = entries.slice();
            next.splice(i, 1);
            next.splice(i + dir, 0, entry);
            update({ entries: next });
          }}
          replace={() => pick(i)}
          remove={() =>
            confirm("Remove exercise and its sets?") &&
            update({ entries: entries.filter((e) => e !== entry) })
          }
        />
      ))}
      <button className="secondary" onClick={() => pick(entries.length)}>
        <Plus size={20} />
        Add exercise
      </button>
      {picker !== undefined && (
        <Library
          close={() => pick(undefined)}
          choose={(e) => {
            if (
              entries[picker] &&
              !confirm("Replace exercise and clear its sets?")
            )
              return;
            replace(picker, newEntry(e, unit));
            pick(undefined);
          }}
        />
      )}
      <button
        className="text-orange"
        onClick={() =>
          draft ? commit(true) : (set(persisted.current), edit(false), fail(""))
        }
      >
        {draft ? "Discard draft" : "Cancel edits"}
      </button>
    </fieldset>
  );
}
