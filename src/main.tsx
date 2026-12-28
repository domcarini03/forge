import { Component, useState, useEffect, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Activity,
  ArrowRight,
  ChevronRight,
  Dumbbell,
  Plus,
  Trophy,
  CalendarDays,
  X,
} from "lucide-react";
import { Nav, type Page } from "./components/Nav";
import { Week } from "./components/Week";
import { Plates } from "./components/Plates";
import { read, start, discard, selectRoutine, logCardio } from "./data/store";
import { activities, type Cardio } from "./data/models";
import "@fontsource-variable/inter/index.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "./style.css";

function App() {
  const data = useLiveQuery(read);
  const [page, setPage] = useState<Page>("Home");
  const [error, setError] = useState("");
  const [today, setToday] = useState(() => new Date());
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const refresh = () => setToday(new Date());
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  function go(p: Page) {
    setPage(p);
    window.scrollTo(0, 0);
  }
  async function save(action: () => PromiseLike<unknown>, after?: () => void) {
    try {
      await action();
      setError("");
      after?.();
    } catch {
      modal.current?.close();
      setError("Could not save. Check device storage and try again.");
    }
  }
  if (!data) return <main>Opening FORGE…</main>;
  const { settings, routines, completed, draft, cardio } = data;
  const routine =
    routines.find((r) => r.id === (draft?.routineId ?? settings.routineId)) ??
    routines[0];
  const history = [
    ...completed.map((w) => ({
      date: w.localDate,
      title: w.name,
      detail: "Strength",
      id: w.id,
    })),
    ...cardio
      .filter((c) => !c.workoutId)
      .map((c) => ({
        date: c.localDate,
        title: c.type,
        detail: c.durationSeconds / 60 + " min",
        id: c.id,
      })),
  ]
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date));
  const last = completed.sort((a, b) =>
    b.localDate.localeCompare(a.localDate),
  )[0];
  const split = (
    <div className="split">
      {routines.map((r) => (
        <button
          key={r.id}
          aria-pressed={r.id === routine.id}
          disabled={!!draft}
          onClick={() => save(() => selectRoutine(r.id))}
        >
          {r.name}
        </button>
      ))}
    </div>
  );
  const launch = (
    <button
      className="primary"
      onClick={() =>
        draft
          ? go("Workout")
          : save(
              () => start(routine),
              () => go("Workout"),
            )
      }
    >
      <Dumbbell size={21} />
      {draft ? "Resume" : "Start"} Workout
      <ArrowRight className="ml-auto" />
    </button>
  );
  const log = (
    <button className="row w-full" onClick={() => modal.current?.showModal()}>
      <span className="tile text-cyan">
        <Activity />
      </span>
      <span className="flex-1 text-left">
        <b>Log cardio</b>
        <small>
          {cardio.length
            ? cardio.reduce((total, c) => total + c.durationSeconds, 0) / 60 +
              " min logged in total"
            : "Track a standalone session"}
        </small>
      </span>
      <Plus className="text-cyan" />
    </button>
  );
  const records = (
    <div className="row">
      <span className="tile text-orange">
        <Trophy />
      </span>
      <div>
        <b>Personal records</b>
        <small>
          {last ? "No records yet" : "Log a lift to set your baseline"}
        </small>
      </div>
    </div>
  );
  return (
    <>
      <main>
        <header className="flex justify-between items-center">
          <button className="brand" onClick={() => go("Home")}>
            <img src="./forge-180.png" alt="" />
            FORGE
          </button>
          <div className="flex items-center gap-2 text-muted text-sm">
            <CalendarDays size={16} />
            {today.toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </div>
        </header>
        {error && (
          <p role="alert" className="text-orange">
            {error}
          </p>
        )}
        {page === "Home" ? (
          <div className="dashboard">
            <h1 className="sr-only">Home</h1>
            <Week
              today={today}
              goal={settings.weeklyGoal}
              completed={completed}
              cardio={cardio}
            />
            <div className="training">
              <section className="hero">
                <Plates />
                <div className="relative">
                  <label>{draft ? "In progress" : "Up next"}</label>
                  <h2>{routine.name}</h2>
                  {split}
                  {launch}
                </div>
              </section>
              {log}
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <h2>Recent activity</h2>
                <button className="link" onClick={() => go("History")}>
                  History <ChevronRight size={16} />
                </button>
              </div>
              <section className="list">
                <div className="row">
                  <span className="tile text-violet">
                    <Dumbbell />
                  </span>
                  <div>
                    <b>{last ? last.name : "No workouts yet"}</b>
                    <small>
                      {last
                        ? last.localDate
                        : "Your last workout will appear here"}
                    </small>
                  </div>
                </div>
                {records}
              </section>
            </div>
          </div>
        ) : (
          <div className="grid gap-4">
            <h1>{page}</h1>
            {page === "Workout" && (
              <>
                <section className="grid gap-4">
                  <label>{draft ? "Saved draft" : "Choose a routine"}</label>
                  <h2>{routine.name}</h2>
                  {draft ? (
                    <>
                      <p>
                        Started {draft.localDate}. This draft is saved on this
                        device. Set logging and finishing workouts are coming in
                        a later phase.
                      </p>
                      <button
                        className="text-orange"
                        onClick={() =>
                          confirm("Discard this workout draft?") &&
                          save(() => discard(draft.id))
                        }
                      >
                        Discard draft
                      </button>
                    </>
                  ) : (
                    <>
                      {split}
                      {launch}
                    </>
                  )}
                </section>
                {log}
              </>
            )}
            {page === "History" && (
              <section>
                {history.length ? (
                  history.map((item) => (
                    <div className="py-3" key={item.id}>
                      <b>{item.title}</b>
                      <small>
                        {item.date} · {item.detail}
                      </small>
                    </div>
                  ))
                ) : (
                  <p>
                    No completed sessions yet. Log cardio to add your first
                    entry.
                  </p>
                )}
              </section>
            )}
            {page === "Progress" && (
              <>
                {records}
                {log}
              </>
            )}
            {page === "Settings" && (
              <section className="grid gap-4">
                <h2>Workout defaults</h2>
                <p>
                  {settings.weeklyGoal} workouts per week · {settings.weight} ·{" "}
                  {settings.distance}
                </p>
                <h2>On-device storage</h2>
                <p>
                  Clearing website data, changing sites or losing this device
                  can erase your records. Backup and restore are not available
                  yet.
                </p>
              </section>
            )}
          </div>
        )}
        <dialog ref={modal} aria-label="Log cardio">
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                fields = new FormData(form);
              save(
                () =>
                  logCardio(
                    fields.get("activity") as Cardio["type"],
                    Number(fields.get("minutes")),
                  ),
                () => {
                  form.reset();
                  modal.current?.close();
                  go("History");
                },
              );
            }}
          >
            <div className="flex justify-between items-center">
              <h2>Log cardio</h2>
              <button
                aria-label="Close"
                type="button"
                onClick={() => modal.current?.close()}
              >
                <X />
              </button>
            </div>
            <label>
              Activity
              <select name="activity">
                {activities.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            <label>
              Duration in minutes
              <input
                name="minutes"
                type="number"
                inputMode="numeric"
                min="1"
                max="1440"
                required
              />
            </label>
            <button className="primary">Save cardio</button>
          </form>
        </dialog>
      </main>
      <Nav page={page} go={go} />
    </>
  );
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main role="alert">
        Unable to open FORGE. Check browser storage permissions and reload.
      </main>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")!).render(
  <Boundary>
    <App />
  </Boundary>,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() =>
      window.alert("Offline setup failed. Reload while connected to retry."),
    );
