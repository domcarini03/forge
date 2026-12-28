import { localDate } from "../data/store";
import type { Workout, Cardio } from "../data/models";
export function Week({
  today,
  goal,
  completed,
  cardio,
}: {
  today: Date;
  goal: number;
  completed: Workout[];
  cardio: Cardio[];
}) {
  const days = Array.from(
    { length: 7 },
    (_, i) =>
      new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - ((today.getDay() + 6) % 7) + i,
      ),
  );
  const count = completed.filter((w) =>
    days.some((d) => localDate(d) === w.localDate),
  ).length;
  return (
    <section>
      <div className="flex items-center justify-between">
        <h2>Weekly goal</h2>
        <span className="text-sm text-muted">
          <b className="text-lime text-xl">{count}</b> / {goal} workouts
        </span>
      </div>
      <div className="flex gap-1.5 my-4" aria-hidden>
        {Array.from({ length: goal }, (_, i) => (
          <div
            className={
              "h-1.5 flex-1 rounded-full " + (i < count ? "bg-lime" : "bg-edge")
            }
            key={i}
          />
        ))}
      </div>
      <div className="flex justify-between">
        {days.map((d) => {
          const key = localDate(d),
            strength = completed.some((w) => w.localDate === key),
            run = cardio.some((c) => c.localDate === key);
          return (
            <div
              key={key}
              className="day"
              aria-current={key === localDate(today) ? "date" : undefined}
            >
              {d.toLocaleDateString("en-US", { weekday: "short" })}
              <strong>{d.getDate()}</strong>
              <span>
                {strength && (
                  <i aria-label="Workout" role="img" className="bg-violet" />
                )}
                {run && (
                  <i aria-label="Cardio" role="img" className="bg-cyan" />
                )}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
