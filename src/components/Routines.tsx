import { groups } from "../data/programs";
import { useState, useEffect, useRef } from "react";
import { ArrowUp, ArrowDown, Copy, Pencil, Trash2, X } from "lucide-react";
import { Library } from "./Library";
import { arrange, saveRoutine } from "../data/store";
import type { Routine } from "../data/models";
type Item = Routine["items"][number];
export function RoutineEditor({
  initial,
  close,
}: {
  initial: Routine;
  close: (saved?: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const [routine, set] = useState(initial);
  const [picker, pick] = useState(false);
  const [error, fail] = useState(false);
  const { items, muscles = [] } = routine;
  const suggestion = muscles.join("/");
  const [manual, setManual] = useState(!!initial.name);
  function toggle(m: string) {
    const next = muscles.includes(m)
      ? muscles.filter((x) => x !== m)
      : [...muscles, m];
    set({
      ...routine,
      muscles: next,
      name: manual ? routine.name : next.join("/"),
    });
  }
  function change(items: Item[]) {
    set({ ...routine, items });
  }
  function move(i: number, dir: number) {
    const next = items.slice();
    const [item] = next.splice(i, 1);
    if (dir) next.splice(i + dir, 0, item);
    change(next);
  }
  return (
    <>
      <dialog ref={dialog} className="library" onCancel={() => close()}>
        <div className="flex justify-between items-center">
          <h2>Routine editor</h2>
          <button aria-label="Close editor" onClick={() => close()}>
            <X />
          </button>
        </div>
        <form
          className="grid gap-4"
          onSubmit={async (ev) => {
            ev.preventDefault();
            try {
              await saveRoutine(routine);
              close(true);
            } catch {
              fail(true);
            }
          }}
        >
          <label>
            Routine name
            <input
              required
              maxLength={120}
              value={routine.name}
              onChange={(ev) => {
                setManual(!!ev.target.value);
                set({ ...routine, name: ev.target.value });
              }}
            />
          </label>
          <fieldset className="muscles">
            <legend>
              Muscle groups <span>· Optional</span>
            </legend>
            <div>
              {groups.map((m) => (
                <button
                  type="button"
                  key={m}
                  aria-pressed={muscles.includes(m)}
                  onClick={() => toggle(m)}
                >
                  {muscles.includes(m) ? "✓ " : ""}
                  {m}
                </button>
              ))}
            </div>
            {suggestion && suggestion !== routine.name && (
              <button
                type="button"
                className="link text-left"
                onClick={() => {
                  setManual(false);
                  set({ ...routine, name: suggestion });
                }}
              >
                Use {suggestion}
              </button>
            )}
          </fieldset>
          {items.map((item, i) => {
            function patch(p: Partial<Item>) {
              change(items.map((x, j) => (j === i ? { ...item, ...p } : x)));
            }
            function num(
              title: string,
              value: number | undefined,
              update: (n: number) => void,
              max?: number,
            ) {
              return (
                <label>
                  {title}
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={max}
                    required={title !== "Rest (s)"}
                    placeholder="Default"
                    value={value || ""}
                    onChange={(ev) => update(Number(ev.target.value))}
                  />
                </label>
              );
            }
            const timed = item.exercise.mode === "timed";
            return (
              <div key={i} className="border-t border-edge pt-3">
                <strong>{item.exercise.name}</strong>
                <small>{item.exercise.equipment}</small>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {num(
                    "Sets",
                    item.targetSets,
                    (n) => patch({ targetSets: n }),
                    100,
                  )}
                  {num(
                    "Rest (s)",
                    item.restSeconds,
                    (n) => patch({ restSeconds: n || undefined }),
                    3600,
                  )}
                  {num(
                    timed ? "Min seconds" : "Min reps",
                    item.repRange[0],
                    (n) => patch({ repRange: [n, item.repRange[1]] }),
                  )}
                  {num(
                    timed ? "Max seconds" : "Max reps",
                    item.repRange[1],
                    (n) => patch({ repRange: [item.repRange[0], n] }),
                  )}
                </div>
                <div className="tools">
                  <button
                    type="button"
                    disabled={!i}
                    onClick={() => move(i, -1)}
                  >
                    Move up
                  </button>
                  <button
                    type="button"
                    disabled={i === items.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    Move down
                  </button>
                  <button
                    type="button"
                    className="text-orange"
                    onClick={() => move(i, 0)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            className="secondary"
            onClick={() => pick(true)}
          >
            Add exercise
          </button>
          {error && (
            <p role="alert">Check the name, ranges and storage, then retry.</p>
          )}
          <button className="primary">Save routine</button>
        </form>
      </dialog>
      {picker && (
        <Library
          close={() => pick(false)}
          choose={(exercise) => {
            change([
              ...items,
              {
                exercise,
                exerciseId: exercise.id,
                targetSets: 3,
                repRange: exercise.mode === "timed" ? [30, 60] : [8, 12],
              },
            ]);
            pick(false);
            requestAnimationFrame(() =>
              dialog.current?.scrollTo(0, dialog.current.scrollHeight),
            );
          }}
        />
      )}
    </>
  );
}
export function Routines({
  rows,
  start,
}: {
  rows: Routine[];
  start: (r: Routine) => void;
}) {
  const [edit, open] = useState<Routine>();
  const [error, fail] = useState(false);
  function order(id: string, dir: -1 | 0 | 1) {
    fail(false);
    arrange(id, dir).catch(() => fail(true));
  }
  return (
    <section>
      <div className="flex items-center justify-between">
        <h2>My routines</h2>
        <button
          className="link"
          onClick={() =>
            open({
              program: rows[0].program,
              id: crypto.randomUUID(),
              name: "",
              position: -1,
              items: [],
            })
          }
        >
          New routine
        </button>
      </div>
      {error && <p role="alert">Could not update routines.</p>}
      {rows.map((r, i) => (
        <div className="border-t border-edge pt-3" key={r.id}>
          <div className="flex items-center justify-between">
            <div>
              <b>{r.name}</b>
              {r.muscles?.length ? (
                <small className="text-violet">{r.muscles.join(" · ")}</small>
              ) : null}
              <small>{r.items.length} exercises</small>
            </div>
            <button
              className="link"
              aria-label={"Start " + r.name}
              onClick={() => start(r)}
            >
              Start
            </button>
          </div>
          <div className="tools mb-2">
            <button aria-label={"Edit " + r.name} onClick={() => open(r)}>
              <Pencil />
              Edit
            </button>
            <button
              aria-label={"Duplicate " + r.name}
              onClick={() =>
                open({
                  ...r,
                  id: crypto.randomUUID(),
                  name: r.name.slice(0, 115) + " copy",
                  position: -1,
                })
              }
            >
              <Copy />
              Duplicate
            </button>
            <button
              disabled={!i}
              aria-label={"Move " + r.name + " up"}
              onClick={() => order(r.id, -1)}
            >
              <ArrowUp />
              Up
            </button>
            <button
              disabled={i === rows.length - 1}
              aria-label={"Move " + r.name + " down"}
              onClick={() => order(r.id, 1)}
            >
              <ArrowDown />
              Down
            </button>
            {rows.length > 1 && (
              <button
                className="text-orange"
                aria-label={"Delete " + r.name}
                onClick={() =>
                  confirm(
                    "Delete this routine? Past workouts will stay intact.",
                  ) && order(r.id, 0)
                }
              >
                <Trash2 />
                Delete
              </button>
            )}
          </div>
        </div>
      ))}
      {edit && <RoutineEditor initial={edit} close={() => open(undefined)} />}
    </section>
  );
}
