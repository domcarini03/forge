import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Sunrise, ChevronRight } from "lucide-react";
import { localDate, personal, writeEntry } from "../data/store";
import { muscles } from "../data/library";
import type { Measurement, Unit, Recovery } from "../data/models";
import { convert, fmt } from "../data/analytics";
import { Chart, start } from "./Progress";
import { Editor, base } from "./PersonalEditor";
import { Photos } from "./Photos";
import "./personal.css";

const kinds = [
  "Body weight",
  "Chest",
  "Arms",
  "Waist",
  "Hips",
  "Thighs",
  "Calves",
];
const mass = (u: string) => u === "lb" || u === "kg";
function value(m: Measurement, to: string) {
  if (m.unit === to) return m.value;
  return mass(to)
    ? convert(m.value, m.unit as Unit, to as Unit)
    : to === "cm"
      ? m.value * 2.54
      : m.value / 2.54;
}
function Measurements({ unit }: { unit: Unit }) {
  const rows =
    useLiveQuery(() => personal.measurements.orderBy("localDate").toArray()) ??
    [];
  rows.sort(
    (a, b) =>
      a.localDate.localeCompare(b.localDate) ||
      (a.createdAt ?? 0) - (b.createdAt ?? 0),
  );
  const [edit, set] = useState<Measurement | "new">(),
    [kind, choose] = useState(kinds[0]),
    [selected, select] = useState(""),
    [display, change] = useState("");
  const row = edit === "new" ? undefined : edit;
  const types = [...new Set(rows.map((m) => m.kind))];
  const current = types.includes(selected) ? selected : rows.at(-1)?.kind;
  const series = rows.filter((m) => m.kind === current);
  const latest = series.at(-1);
  const units = latest && mass(latest.unit) ? ["lb", "kg"] : ["in", "cm"];
  const to = units.includes(display) ? display : (latest?.unit ?? unit);
  const choices =
    kind === kinds[0]
      ? ["lb", "kg"]
      : kind === "Custom"
        ? ["in", "cm", "lb", "kg"]
        : ["in", "cm"];
  function open(m?: Measurement) {
    choose(
      m
        ? kinds.includes(m.kind)
          ? m.kind
          : "Custom"
        : current
          ? kinds.includes(current)
            ? current
            : "Custom"
          : kinds[0],
    );
    set(m ?? "new");
  }
  return (
    <section>
      <div className="flex justify-between items-center">
        <h2>Measurements</h2>
        <button onClick={() => open()}>Log measurement</button>
      </div>
      {latest ? (
        <>
          <div className="splitInputs">
            <select
              aria-label="Measurement trend"
              value={current}
              onChange={(e) => {
                select(e.target.value);
                change("");
              }}
            >
              {types.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <select
              aria-label="Chart unit"
              value={to}
              onChange={(e) => change(e.target.value)}
            >
              {units.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
          <div>
            <small>Latest · {latest.localDate}</small>
            <strong className="text-lime text-2xl">
              {fmt(value(latest, to))} {to}
            </strong>
          </div>
          <Chart
            key={current}
            points={series
              .filter((m) => mass(m.unit) === mass(to))
              .map((m) => ({ label: m.localDate, value: value(m, to) }))}
            unit={to}
          />
          <h2>History</h2>
          {series
            .slice()
            .reverse()
            .map((m) => (
              <button className="entry" key={m.id} onClick={() => open(m)}>
                <b>
                  {m.value} {m.unit} · {m.localDate}
                </b>
                <small>{m.notes}</small>
                <span>Edit</span>
              </button>
            ))}
        </>
      ) : (
        <p>Log a dated measurement to see your history and trend.</p>
      )}
      {edit && (
        <Editor
          name="measurement"
          row={row}
          close={() => set(undefined)}
          remove={() => writeEntry(personal.measurements, row)}
          save={async (f) => {
            const name =
              kind === "Custom" ? String(f.get("custom")).trim() : kind;
            const u = String(f.get("unit")),
              n = Number(f.get("value"));
            if (
              !name ||
              (kind === "Custom" &&
                kinds.some((k) => k.toLowerCase() === name.toLowerCase()))
            )
              throw Error(
                "Use a distinct custom name or select the existing measurement.",
              );
            if (!Number.isFinite(n) || n <= 0)
              throw Error("Enter a positive value.");
            if (rows.some((m) => m.kind === name && mass(m.unit) !== mass(u)))
              throw Error(
                "Keep the same measurement type. Use a separate name for weight and length.",
              );
            await writeEntry(personal.measurements, row, {
              ...base(f, row?.id),
              kind: name,
              unit: u,
              value: n,
            });
            select(name);
            change(u);
          }}
        >
          <label>
            Measurement
            <select
              aria-label="Measurement type"
              value={kind}
              onChange={(e) => choose(e.target.value)}
            >
              {[...kinds, "Custom"].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          {kind === "Custom" && (
            <label>
              Custom name
              <input
                required
                name="custom"
                maxLength={64}
                defaultValue={
                  row?.kind ??
                  (current && !kinds.includes(current) ? current : "")
                }
              />
            </label>
          )}
          <div className="splitInputs">
            <label>
              Value
              <input
                type="number"
                step="any"
                inputMode="decimal"
                min="0"
                required
                name="value"
                defaultValue={row?.value}
              />
            </label>
            <label>
              Unit
              <select
                name="unit"
                key={kind}
                defaultValue={
                  row?.unit ??
                  (current === kind ||
                  (kind === "Custom" && current && !kinds.includes(current))
                    ? latest?.unit
                    : undefined) ??
                  (kind === kinds[0] ? unit : unit === "kg" ? "cm" : "in")
                }
              >
                {choices.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </label>
          </div>
        </Editor>
      )}
    </section>
  );
}
export function Body({ unit }: { unit: Unit }) {
  return (
    <div className="analytics personal bodyPanel">
      <Measurements unit={unit} />
      <Photos />
    </div>
  );
}
const metrics = {
  energy: "Energy",
  sleepQuality: "Sleep quality",
  soreness: "Soreness",
  motivation: "Motivation",
  readiness: "Readiness",
};
type Metric = keyof typeof metrics;
const keys = Object.keys(metrics) as Metric[];
function summary(r: Recovery) {
  return keys
    .filter((k) => r[k] != null)
    .map((k) => metrics[k] + " " + r[k] + "/5")
    .join(" · ");
}
export function Daily({ date, open }: { date: string; open: () => void }) {
  const today = useLiveQuery(
    () => personal.recovery.where("localDate").equals(date).first(),
    [date],
  );
  const count = useLiveQuery(
    () =>
      personal.recovery
        .where("localDate")
        .between(start(date), date, true, true)
        .count(),
    [date],
  );
  return (
    <button className="row w-full text-left" onClick={open}>
      <span className="tile text-orange">
        <Sunrise />
      </span>
      <span className="flex-1">
        <b>{today ? "Today's recovery" : "Daily check-in"}</b>
        <small>
          {count
            ? count +
              (count === 1 ? " check-in this week" : " check-ins this week")
            : "Recovery · optional"}
        </small>
      </span>
      <ChevronRight size={16} />
    </button>
  );
}
export function RecoveryPanel() {
  const rows =
    useLiveQuery(() =>
      personal.recovery.orderBy("localDate").reverse().toArray(),
    ) ?? [];
  const [metric, select] = useState<Metric>("energy"),
    [edit, set] = useState<Recovery | "new">();
  const row = edit === "new" ? undefined : edit;
  const today = rows.find((r) => r.localDate === localDate());
  const weeks = new Map<string, number[]>();
  for (const r of rows) {
    const n = r[metric];
    if (n == null) continue;
    const week = start(r.localDate);
    if (!weeks.has(week)) weeks.set(week, []);
    weeks.get(week)!.push(n);
  }
  return (
    <div className="analytics personal recoveryPanel">
      <section>
        <h2>Daily recovery</h2>
        <p>
          {today
            ? summary(today) || "Checked in today."
            : "Check in when you like. Skip any rating."}
        </p>
        <button className="accent" onClick={() => set(today ?? "new")}>
          {today ? "Edit today" : "Check in today"}
        </button>
        {today && <button onClick={() => set("new")}>Add past check-in</button>}
      </section>
      <section>
        <h2>Weekly averages</h2>
        <select
          aria-label="Recovery trend"
          value={metric}
          onChange={(e) => select(e.target.value as Metric)}
        >
          {keys.map((k) => (
            <option value={k} key={k}>
              {metrics[k]}
            </option>
          ))}
        </select>
        {weeks.size ? (
          <>
            <Chart
              key={metric}
              unit="/ 5"
              scaleMax={5}
              points={[...weeks].reverse().map(([label, values]) => ({
                label:
                  label +
                  " · " +
                  values.length +
                  (values.length === 1 ? " rating" : " ratings"),
                value: values.reduce((a, b) => a + b, 0) / values.length,
              }))}
            />
            <small>Weeks start Monday. Only logged ratings contribute.</small>
          </>
        ) : (
          <p>Log {metrics[metric].toLowerCase()} to see its weekly trend.</p>
        )}
      </section>
      <section>
        <h2>Check-in history</h2>
        {!rows.length && <p>Your optional check-ins will appear here.</p>}
        {rows.map((r) => (
          <button key={r.id} className="entry" onClick={() => set(r)}>
            <b>{r.localDate}</b>
            <small>{summary(r)}</small>
            <small>{r.muscleGroups?.join(", ")}</small>
            <small>{r.notes}</small>
            <span>Edit</span>
          </button>
        ))}
      </section>
      {edit && (
        <Editor
          name="check-in"
          row={row}
          close={() => set(undefined)}
          remove={() => writeEntry(personal.recovery, row)}
          save={async (f) => {
            const ratings: Partial<Record<Metric, number>> = {};
            for (const k of keys) if (f.get(k)) ratings[k] = Number(f.get(k));
            const data = base(f, row?.id),
              muscleGroups = f.getAll("muscle").map(String);
            if (
              !Object.keys(ratings).length &&
              !muscleGroups.length &&
              !data.notes
            )
              throw Error(
                "Add a rating, muscle group or note, or close to skip.",
              );
            await writeEntry(personal.recovery, row, {
              ...data,
              ...ratings,
              muscleGroups,
            });
            const first = keys.find((k) => ratings[k]);
            if (first) select(first);
          }}
        >
          <small>
            1 = low · 5 = high. Higher soreness means more soreness.
          </small>
          {keys.map((k) => (
            <label className="rating" key={k}>
              {metrics[k]}
              <select
                aria-label={metrics[k]}
                name={k}
                defaultValue={row?.[k] ?? ""}
              >
                <option value="">Skip</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          ))}
          <details open={!!row?.muscleGroups?.length}>
            <summary>Sore muscle groups</summary>
            <div className="muscleChoices">
              {[...new Set([...muscles, ...(row?.muscleGroups ?? [])])].map(
                (m) => (
                  <label key={m}>
                    <input
                      name="muscle"
                      type="checkbox"
                      value={m}
                      defaultChecked={row?.muscleGroups?.includes(m)}
                    />
                    {m}
                  </label>
                ),
              )}
            </div>
          </details>
        </Editor>
      )}
    </div>
  );
}
