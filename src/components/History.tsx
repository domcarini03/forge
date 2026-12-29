import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { localDate } from "../data/store";

type Activity = {
  date: string;
  title: string;
  detail: string;
  strength?: boolean;
  id: string;
  exercises?: string;
};
export function History({
  items,
  review,
}: {
  items: Activity[];
  review: (id: string) => void;
}) {
  const [month, setMonth] = useState(new Date());
  const [all, showAll] = useState(false);
  const [date, select] = useState("");
  const [query, search] = useState("");
  const year = month.getFullYear(),
    m = month.getMonth();
  const offset = (new Date(year, m, 1).getDay() + 6) % 7;
  const days = new Date(year, m + 1, 0).getDate();
  const shift = (delta: number) => {
    showAll(false);
    setMonth(new Date(year, m + delta, 1));
    select("");
  };
  const daysByDate = new Map<string, Activity[]>();
  for (const item of items) {
    if (!daysByDate.has(item.date)) daysByDate.set(item.date, []);
    daysByDate.get(item.date)!.push(item);
  }
  const visible = items.filter(
    (item) =>
      (all ||
        (date
          ? item.date === date
          : item.date.startsWith(localDate(month).slice(0, 7)))) &&
      [
        item.date,
        item.title,
        item.detail,
        item.exercises,
        item.strength ? "strength" : "cardio",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <section className="calendar">
        <div className="flex justify-between items-center">
          <button aria-label="Previous month" onClick={() => shift(-1)}>
            <ChevronLeft />
          </button>
          <h2>
            {month.toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
            })}
          </h2>
          <button aria-label="Next month" onClick={() => shift(1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="grid grid-cols-7 text-center">
          {"Mon Tue Wed Thu Fri Sat Sun".split(" ").map((d) => (
            <small key={d}>{d}</small>
          ))}
          {Array.from({ length: days }, (_, i) => {
            const key = localDate(new Date(year, m, i + 1));
            const rows = daysByDate.get(key) ?? [];
            const strength = rows.some((x) => x.strength),
              cardio = rows.some((x) => !x.strength);
            return (
              <button
                key={key}
                style={i ? undefined : { gridColumnStart: offset + 1 }}
                aria-current={key === localDate() ? "date" : undefined}
                aria-pressed={date === key}
                aria-label={
                  key +
                  rows.map((r) => " " + r.title).join("") +
                  (strength ? " strength" : "") +
                  (cardio ? " cardio" : "") +
                  (!rows.length ? " no activity" : "")
                }
                onClick={() => {
                  showAll(false);
                  select(date === key ? "" : key);
                }}
              >
                {i + 1}
                <span>
                  {strength && <i />}
                  {cardio && <em />}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-violet">● Strength</span>
          <span className="text-cyan">◆ Cardio</span>
          <span>No mark · Rest</span>
        </div>
      </section>
      <section>
        <div className="flex justify-between items-center">
          <h2>
            {all
              ? "All sessions"
              : date ||
                month.toLocaleDateString("en-US", {
                  month: "short",
                  year: "numeric",
                })}
          </h2>
          <button
            className="link"
            onClick={() => {
              showAll(false);
              setMonth(new Date());
              select(localDate());
            }}
          >
            Today
          </button>
          <button
            className="link"
            onClick={() => {
              select("");
              showAll(!all);
              search("");
            }}
          >
            {all ? "Month" : "All dates"}
          </button>
        </div>
        <input
          type="search"
          aria-label="Search sessions or exercises"
          placeholder="Search sessions or exercises"
          value={query}
          onChange={(ev) => search(ev.target.value)}
        />
        {!visible.length && (
          <p className="py-4">
            {items.length
              ? "No sessions match these dates or filters."
              : "Finish a workout or log cardio to see your history."}
          </p>
        )}
        {visible.map((item) =>
          item.strength ? (
            <button
              className="flex justify-between items-center w-full text-left py-3 border-b border-edge"
              key={item.id}
              onClick={() => review(item.id)}
            >
              <span>
                <b>{item.title}</b>
                <small>
                  {item.date} · {item.detail}
                </small>
              </span>
              <ChevronRight />
            </button>
          ) : (
            <button
              className="py-3 w-full text-left text-cyan border-b border-edge"
              key={item.id}
              onClick={() => review(item.id)}
            >
              <b>{item.title}</b>
              <small>
                {item.date} · {item.detail}
              </small>
            </button>
          ),
        )}
      </section>
    </>
  );
}
