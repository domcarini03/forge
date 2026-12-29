import { useState, useEffect, useRef } from "react";
import { activities, type Cardio, type Workout } from "../data/models";
import { localDate } from "../data/store";
import { fmt } from "../data/analytics";
import { duration } from "../data/session";
import { title, distance, pace, running, type Distance } from "../data/cardio";
import "./cardio.css";

export function CardioDetails({
  row: c,
  unit,
}: {
  row: Cardio;
  unit: Distance;
}) {
  const d = distance(c, unit);
  return (
    <div className="cardioDetails">
      <h2 className="text-cyan">{title(c)}</h2>
      <small>
        {c.localDate} · {duration(c.durationSeconds * 1000)}
        {c.workoutId ? " · Linked workout" : ""}
      </small>
      {d > 0 && (
        <p>
          {fmt(d)} {unit} · {fmt((d * 3600) / c.durationSeconds)} {unit}/h
          average
          {(running(c) ||
            c.type === "Outdoor walk" ||
            c.type === "Treadmill") &&
            " · " + pace(c.durationSeconds / d) + " /" + unit}
        </p>
      )}
      {c.speed != null && (
        <p>
          Speed {c.speed} {c.distanceUnit}/h
        </p>
      )}
      {c.incline != null && <p>Incline {c.incline}%</p>}
      {c.level != null && <p>Resistance / level {c.level}</p>}
      {c.heartRate != null && <p>{c.heartRate} bpm</p>}
      {c.effort != null && <p>Effort {c.effort}/10</p>}
      {c.notes && <p className="whitespace-pre-wrap">{c.notes}</p>}
    </div>
  );
}
type Props = {
  row?: Cardio;
  unit: Distance;
  linkedDate?: string;
  close: () => void;
  save: (c?: Cardio) => Promise<void> | void;
};
export function CardioDialog({ row, unit, linkedDate, close, save }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const [editing, edit] = useState(!row),
    [type, choose] = useState<Cardio["type"]>(row?.type ?? "Treadmill");
  const [measure, setMeasure] = useState(row?.distanceUnit ?? unit);
  const [busy, lock] = useState(false),
    [error, fail] = useState("");
  const machine = [
    "Cycling",
    "Stair climber",
    "Elliptical",
    "Rower",
    "Other",
  ].includes(type);
  const belt = type === "Treadmill",
    custom = type === "Other";
  const linked = linkedDate ?? (row?.workoutId ? row.localDate : undefined);
  async function commit(c?: Cardio) {
    if (busy) return;
    lock(true);
    try {
      await save(c);
      close();
    } catch {
      fail("Could not save. Check storage or reopen the latest session.");
      lock(false);
    }
  }
  function number(
    label: string,
    name: string,
    value?: number,
    min = 0,
    max?: number,
    step = "any",
  ) {
    return (
      <label key={name}>
        {label}
        <input
          type="number"
          inputMode={step === "1" ? "numeric" : "decimal"}
          name={name}
          step={step}
          min={min}
          max={max}
          defaultValue={value}
        />
      </label>
    );
  }
  return (
    <dialog
      ref={ref}
      className="cardioDialog"
      onCancel={close}
      aria-label="Cardio session"
    >
      <div className="flex justify-between items-center">
        <h2>
          {editing
            ? row
              ? "Edit cardio"
              : linked
                ? "Add cardio"
                : "Log cardio"
            : "Cardio session"}
        </h2>
        <button onClick={close} disabled={busy} aria-label="Close cardio">
          ✕
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!editing && row ? (
        <div className="grid gap-3">
          <CardioDetails row={row} unit={unit} />
          <button className="secondary" onClick={() => edit(true)}>
            Edit cardio
          </button>
          <button
            disabled={busy}
            className="text-orange"
            onClick={() => confirm("Delete this cardio session?") && commit()}
          >
            Delete cardio
          </button>
        </div>
      ) : (
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            const f = new FormData(ev.currentTarget);
            const num = (n: string) =>
              f.get(n) ? Number(f.get(n)) : undefined;
            const durationSeconds =
              (num("minutes") ?? 0) * 60 + (num("seconds") ?? 0);
            if (
              !Number.isSafeInteger(durationSeconds) ||
              durationSeconds <= 0 ||
              durationSeconds > 86400
            )
              return fail("Enter a duration from one second through 24 hours.");
            const customName = String(f.get("custom") ?? "").trim();
            if (custom && !customName) return fail("Enter an activity name.");
            commit({
              id: row?.id ?? crypto.randomUUID(),
              workoutId: row?.workoutId,
              type,
              localDate: linked ?? String(f.get("date")),
              customName: customName || undefined,
              treadmillMode: (f.get("mode") ||
                undefined) as Cardio["treadmillMode"],
              durationSeconds,
              distance: num("distance"),
              distanceUnit: measure,
              speed: num("speed"),
              incline: num("incline"),
              level: num("level"),
              heartRate: num("hr"),
              effort: num("effort"),
              notes: String(f.get("notes") ?? "").trim() || undefined,
            });
          }}
        >
          <label>
            Activity
            <select
              aria-label="Activity"
              value={type}
              onChange={(e) => choose(e.target.value as Cardio["type"])}
            >
              {activities.map((a) => (
                <option key={a} value={a}>
                  {a === "Other" ? "Custom activity" : a}
                </option>
              ))}
            </select>
          </label>
          {custom && (
            <label>
              Activity name
              <input
                name="custom"
                required
                maxLength={80}
                defaultValue={row?.customName}
              />
            </label>
          )}
          {belt && (
            <label>
              Treadmill activity
              <select name="mode" defaultValue={row?.treadmillMode ?? ""}>
                <option value="">Unspecified</option>
                <option>Run</option>
                <option>Walk</option>
              </select>
            </label>
          )}
          {linked ? (
            <small>Workout date · {linked}</small>
          ) : (
            <label>
              Session date
              <input
                type="date"
                name="date"
                required
                max={localDate()}
                defaultValue={row?.localDate ?? localDate()}
              />
            </label>
          )}
          <div className="pair">
            {number(
              "Minutes",
              "minutes",
              row ? Math.floor(row.durationSeconds / 60) : undefined,
              0,
              1440,
              "1",
            )}
            {number(
              "Seconds",
              "seconds",
              row ? row.durationSeconds % 60 : undefined,
              0,
              59,
              "1",
            )}
          </div>
          <small>Optional details</small>
          {type !== "Stair climber" && (
            <div className="pair">
              {number("Distance", "distance", row?.distance, 0.000001)}
              <label>
                Unit
                <select
                  value={measure}
                  onChange={(e) => setMeasure(e.target.value as Distance)}
                >
                  <option>mi</option>
                  <option>km</option>
                </select>
              </label>
            </div>
          )}
          {(belt || type === "Cycling" || custom || type === "Elliptical") &&
            number("Speed (" + measure + "/h)", "speed", row?.speed)}
          {(belt || type === "Elliptical" || custom) &&
            number("Incline (%)", "incline", row?.incline, -100, 100)}
          {machine && number("Resistance / level", "level", row?.level)}
          <div className="pair">
            {number(
              "Heart rate (bpm)",
              "hr",
              row?.heartRate,
              1,
              undefined,
              "1",
            )}
            {number("Effort (1–10)", "effort", row?.effort, 1, 10, "0.5")}
          </div>
          <label>
            Notes
            <textarea name="notes" rows={2} defaultValue={row?.notes} />
          </label>
          <button className="primary" disabled={busy}>
            Save cardio
          </button>
        </form>
      )}
    </dialog>
  );
}
export function WorkoutCardio({
  session,
  unit,
  update,
}: {
  session: Workout;
  unit: Distance;
  update?: (p: Partial<Workout>) => void;
}) {
  const [open, set] = useState<Cardio | "new">();
  const rows = session.cardio ?? [];
  if (!update && !rows.length) return null;
  return (
    <section className="grid gap-3">
      <h2 className="text-cyan">Workout cardio</h2>
      {rows.map((c) =>
        update ? (
          <button className="secondary" key={c.id} onClick={() => set(c)}>
            {title(c)} · {duration(c.durationSeconds * 1000)}
          </button>
        ) : (
          <CardioDetails
            key={c.id}
            row={{ ...c, localDate: session.localDate }}
            unit={unit}
          />
        ),
      )}
      {update && (
        <button className="secondary text-cyan" onClick={() => set("new")}>
          Add cardio
        </button>
      )}
      {open && update && (
        <CardioDialog
          row={open === "new" ? undefined : open}
          unit={unit}
          linkedDate={session.localDate}
          close={() => set(undefined)}
          save={(c) =>
            update({
              cardio: [
                ...rows.filter((r) => r !== open),
                ...(c ? [{ ...c, workoutId: session.id }] : []),
              ],
            })
          }
        />
      )}
    </section>
  );
}
