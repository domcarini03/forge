import { useState } from "react";
import { localDate } from "../data/store";
import {
  byActivity,
  activityName,
  distance,
  pace,
  runningStats,
  seconds,
  title,
  type Distance,
} from "../data/cardio";
import type { Cardio } from "../data/models";
import { fmt } from "../data/analytics";
import { Chart, start } from "./Progress";

export function CardioProgress({
  rows,
  unit,
  today,
}: {
  rows: Cardio[];
  unit: Distance;
  today: Date;
}) {
  const [range, setRange] = useState(30),
    [activity, filter] = useState(""),
    [monthly, period] = useState(false),
    [trend, metric] = useState("Minutes");
  const from = new Date(today);
  from.setDate(from.getDate() - range + 1);
  const since = range ? localDate(from) : "",
    end = localDate(today);
  const groups = byActivity(rows, unit);
  const selected = groups.some(([k]) => k === activity) ? activity : "";
  const data = rows
    .filter(
      (c) =>
        c.localDate >= since &&
        c.localDate <= end &&
        (!selected || activityName(c) === selected),
    )
    .sort((a, b) => a.localDate.localeCompare(b.localDate));
  const stats = runningStats(data, unit);
  const buckets = new Map<string, Cardio[]>();
  for (const c of data) {
    const key = start(c.localDate, monthly);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(c);
  }
  const points = [];
  const cursor = new Date(
    start(since || data[0]?.localDate || end, monthly) + "T12:00:00",
  );
  while (data.length && localDate(cursor) <= end) {
    const k = localDate(cursor),
      group = buckets.get(k) ?? [];
    const runs = runningStats(group, unit);
    const value =
      trend === "Minutes"
        ? seconds(group) / 60
        : trend === "Sessions"
          ? group.length
          : trend === "Run distance"
            ? runs.distance
            : runs.pace;
    if (value !== undefined)
      points.push({ label: monthly ? k.slice(0, 7) : k, value });
    if (monthly) cursor.setMonth(cursor.getMonth() + 1);
    else cursor.setDate(cursor.getDate() + 7);
  }
  const paceChart = trend === "Run pace";
  const showRun = (c: Cardio) => (
    <small>
      {title(c)} · {c.localDate} · {fmt(distance(c, unit))} {unit} ·{" "}
      {pace(c.durationSeconds / distance(c, unit))} /{unit}
    </small>
  );
  return (
    <div className="analytics endurance">
      <section>
        <h2>Cardio overview</h2>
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
        <select
          aria-label="Filter activity"
          value={selected}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All activities</option>
          {groups.map(([k]) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        {data.length ? (
          <>
            <div className="metrics">
              {[
                ["Minutes", fmt(seconds(data) / 60)],
                ["Sessions", data.length],
                ["Active days", new Set(data.map((c) => c.localDate)).size],
                ["Avg. minutes", fmt(seconds(data) / 60 / data.length)],
              ].map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            <div className="ranges">
              {["Weekly", "Monthly"].map((label, i) => (
                <button
                  key={label}
                  aria-pressed={!!i === monthly}
                  onClick={() => period(!!i)}
                >
                  {label}
                </button>
              ))}
            </div>
            <select
              aria-label="Cardio metric"
              value={trend}
              onChange={(e) => metric(e.target.value)}
            >
              {["Minutes", "Sessions", "Run distance", "Run pace"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            {trend.startsWith("Run") && !stats.runs.length ? (
              <p>Choose a run with a logged distance to see running trends.</p>
            ) : (
              <Chart
                key={selected + monthly + trend + range}
                points={points}
                unit={
                  paceChart
                    ? "/" + unit
                    : trend === "Run distance"
                      ? unit
                      : trend.toLowerCase()
                }
                format={paceChart ? pace : fmt}
              />
            )}
          </>
        ) : (
          <p>
            {rows.length
              ? "No cardio in this range. Try a different filter."
              : "Log your first cardio session to see duration and distance trends."}
          </p>
        )}
      </section>
      {data.length > 0 && (
        <>
          <section>
            <h2>By activity</h2>
            {byActivity(data, unit).map(([k, t]) => (
              <div key={k}>
                <b>{k}</b>
                <small>
                  {t.count} sessions · {fmt(t.seconds / 60)} min ·{" "}
                  {t.distance ? fmt(t.distance) + " " + unit : "No distance"}
                </small>
                <div className="track">
                  <i
                    style={{ width: (t.seconds / seconds(data)) * 100 + "%" }}
                  />
                </div>
              </div>
            ))}
          </section>
          <section>
            <h2>Running</h2>
            {stats.longest ? (
              <>
                <div className="metrics">
                  <div>
                    <small>Run distance</small>
                    <strong>
                      {fmt(stats.distance)} {unit}
                    </strong>
                  </div>
                  <div>
                    <small>Average pace</small>
                    <strong>
                      {pace(stats.pace!)} /{unit}
                    </strong>
                  </div>
                </div>
                <div>
                  <b>Longest run</b>
                  {showRun(stats.longest)}
                </div>
                <div>
                  <b>Fastest session pace</b>
                  {[...stats.fastest].map(([k, c]) => (
                    <div key={k}>{showRun(c)}</div>
                  ))}
                </div>
                <small>
                  Average pace uses total time divided by total distance.
                  Fastest paces compare full sessions within each running type.
                </small>
              </>
            ) : (
              <p>
                Log distance on an outdoor run or select Run on a treadmill
                session to track pace.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
