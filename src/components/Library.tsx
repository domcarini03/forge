import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Pencil, Plus, X } from "lucide-react";
import { library, muscles, equipment, modes } from "../data/library";
import type { Exercise } from "../data/models";
import { customExercises, saveExercise } from "../data/store";

export function Library({
  choose,
  close,
}: {
  choose?: (exercise: Exercise) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const custom = useLiveQuery(customExercises) ?? [];
  const [query, search] = useState(""),
    [muscle, filter] = useState(""),
    [gear, equip] = useState("");
  const [archived, showArchived] = useState(false);
  const [edit, setEdit] = useState<Exercise>();
  const [error, fail] = useState(false);
  const rows = [...custom, ...library].filter(
    (e) =>
      !!e.archived === archived &&
      (!muscle || muscle === e.primaryMuscle) &&
      (!gear || gear === e.equipment) &&
      query
        .toLowerCase()
        .split(/\s+/)
        .every((q) =>
          [e.name, e.equipment, e.primaryMuscle, e.mode, ...e.secondaryMuscles]
            .join(" ")
            .toLowerCase()
            .replaceAll("-", "")
            .includes(q.replaceAll("-", "")),
        ),
  );
  function open(e: Exercise) {
    fail(false);
    setEdit(e);
    ref.current?.scrollTo(0, 0);
  }
  return (
    <dialog
      className="library"
      ref={ref}
      onCancel={close}
      aria-label="Exercise library"
    >
      <div className="flex items-center justify-between">
        <h2>{edit ? "Custom exercise" : "Exercise library"}</h2>
        <button aria-label="Close library" onClick={close}>
          <X className="mx-auto" />
        </button>
      </div>
      {edit ? (
        <form
          className="grid gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            const exercise = {
              ...edit,
              name: edit.name.trim(),
              pair:
                edit.equipment === "Dumbbell" &&
                edit.mode === "weighted" &&
                !!edit.pair,
            };
            try {
              await saveExercise(exercise);
              setEdit(undefined);
              showArchived(false);
              search("");
              filter("");
              equip("");
              if (choose && !custom.some((c) => c.id === exercise.id))
                choose(exercise);
            } catch {
              fail(true);
            }
          }}
        >
          <label>
            Exercise name
            <input
              autoFocus
              required
              maxLength={70}
              value={edit.name}
              onChange={(ev) => setEdit({ ...edit, name: ev.target.value })}
            />
          </label>
          <label>
            Primary muscle
            <select
              value={edit.primaryMuscle}
              onChange={(ev) =>
                setEdit({ ...edit, primaryMuscle: ev.target.value })
              }
            >
              {muscles.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            Equipment
            <select
              value={edit.equipment}
              onChange={(ev) => {
                const equipment = ev.target.value;
                setEdit({
                  ...edit,
                  equipment,
                  pair: equipment === "Dumbbell",
                  mode:
                    equipment === "Bodyweight"
                      ? "bodyweight"
                      : equipment === "Assisted"
                        ? "assisted"
                        : "weighted",
                });
              }}
            >
              {equipment.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            Logging mode
            <select
              value={edit.mode}
              onChange={(ev) =>
                setEdit({ ...edit, mode: ev.target.value as Exercise["mode"] })
              }
            >
              {modes.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          {edit.equipment === "Dumbbell" && edit.mode === "weighted" && (
            <label>
              Dumbbells per rep
              <select
                value={edit.pair ? "2" : "1"}
                onChange={(ev) =>
                  setEdit({ ...edit, pair: ev.target.value === "2" })
                }
              >
                <option>1</option>
                <option>2</option>
              </select>
            </label>
          )}
          <p>
            Changes apply to future selections. Existing sessions keep their
            original details.
          </p>
          {error && <p role="alert">Check the name and device storage.</p>}
          <button className="primary">Save exercise</button>
          {custom.some((c) => c.id === edit.id) && (
            <button
              type="button"
              className="text-orange"
              onClick={async () => {
                if (
                  !edit.archived &&
                  !confirm(
                    "Archive this exercise? Saved routines and history will remain.",
                  )
                )
                  return;
                try {
                  await saveExercise({
                    ...custom.find((c) => c.id === edit.id)!,
                    archived: !edit.archived,
                  });
                  setEdit(undefined);
                  showArchived(false);
                } catch {
                  fail(true);
                }
              }}
            >
              {edit.archived ? "Restore exercise" : "Archive exercise"}
            </button>
          )}
          <button type="button" onClick={() => setEdit(undefined)}>
            Cancel
          </button>
        </form>
      ) : (
        <>
          <input
            type="search"
            placeholder="Search exercises"
            aria-label="Search exercises"
            value={query}
            onChange={(ev) => search(ev.target.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Muscle group"
              value={muscle}
              onChange={(ev) => filter(ev.target.value)}
            >
              <option value="">All muscles</option>
              {muscles.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <select
              aria-label="Equipment filter"
              value={gear}
              onChange={(ev) => equip(ev.target.value)}
            >
              <option value="">All equipment</option>
              {equipment.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-between items-center my-2">
            <small>{rows.length} exercises</small>
            <button
              className="link"
              onClick={() =>
                open({
                  id: crypto.randomUUID(),
                  primaryMuscle: muscle || "Chest",
                  equipment: gear || "Barbell",
                  name: "",
                  secondaryMuscles: [],
                  mode:
                    gear === "Bodyweight"
                      ? "bodyweight"
                      : gear === "Assisted"
                        ? "assisted"
                        : "weighted",
                  pair: gear === "Dumbbell",
                  createdAt: Date.now(),
                  archived: false,
                })
              }
            >
              <Plus size={18} /> Create custom
            </button>
          </div>
          {!choose && custom.some((c) => c.archived) && (
            <button className="link" onClick={() => showArchived(!archived)}>
              {archived ? "Show active exercises" : "Show archived exercises"}
            </button>
          )}
          {!rows.length && <p>Try another name or change the filters.</p>}
          {rows.map((e) => {
            const Tag = choose ? "button" : "div";
            return (
              <div
                className="flex items-center border-t border-edge"
                key={e.id}
              >
                <Tag
                  className="text-left py-3 flex-1"
                  onClick={() => choose?.(e)}
                >
                  <b>{e.name}</b>
                  <small>
                    {e.primaryMuscle} · {e.equipment} · {e.mode}
                  </small>
                </Tag>
                {!e.id.startsWith("forge/") && (
                  <button aria-label={"Edit " + e.name} onClick={() => open(e)}>
                    <Pencil size={18} className="mx-auto text-violet" />
                  </button>
                )}
              </div>
            );
          })}
        </>
      )}
    </dialog>
  );
}
