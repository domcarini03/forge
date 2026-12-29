import { DataStorage, due } from "./components/DataStorage";
import { Body, RecoveryPanel, Daily } from "./components/Personal";
import { CardioDialog } from "./components/Cardio";
import { CardioProgress } from "./components/CardioProgress";
import { title as cardioTitle } from "./data/cardio";
import { fmt } from "./data/analytics";
import { Progress, RecordList } from "./components/Progress";
import { analyze } from "./data/analytics";
import { programs, type Program } from "./data/programs";
import { activate, localDate } from "./data/store";
import { Component, useMemo, useState, useEffect, type ReactNode } from "react";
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
} from "lucide-react";
import { Nav, type Page } from "./components/Nav";
import { Week } from "./components/Week";
import { Plates } from "./components/Plates";
import "./workout.css";
import { Session } from "./components/Session";
import { Library } from "./components/Library";
import {
  read,
  readDraft,
  changeWeeklyGoal,
  start,
  changeUnit,
  selectRoutine,
  writeCardio,
  distanceUnit,
} from "./data/store";
import { type Cardio } from "./data/models";
import "@fontsource-variable/inter/index.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "./style.css";
import "./phase3.css";

import "./viewport";
import { History } from "./components/History";

import { RestSettings } from "./components/Rest";
import { Routines } from "./components/Routines";
import "./mobile.css";
function App() {
  const data = useLiveQuery(read);
  const draft = useLiveQuery(readDraft);
  const [restKey, refresh] = useState(0);
  const [page, setPage] = useState<Page>("Home");
  const [detail, open] = useState<string>();
  const [library, browse] = useState(false);
  const [error, setError] = useState("");
  const [today, setToday] = useState(() => new Date());
  const [modal, showCardio] = useState<Cardio | "new">();
  const [section, chooseSection] = useState<keyof typeof sections>("Strength");
  useEffect(() => {
    const refresh = () => {
      const now = new Date();
      setToday((d) => (localDate(d) === localDate(now) ? d : now));
    };
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  function go(p: Page) {
    open(undefined);
    setPage(p);
    window.scrollTo(0, 0);
  }
  async function save(action: () => PromiseLike<unknown>, after?: () => void) {
    try {
      await action();
      setError("");
      after?.();
    } catch {
      setError("Could not save. Check device storage and try again.");
    }
  }
  const stats = useMemo(
    () => analyze(data?.completed ?? [], data?.settings.weight ?? "lb"),
    [data?.completed, data?.settings.weight],
  );
  if (!data || draft === undefined) return <main>Opening FORGE…</main>;
  const { settings, program, routines, completed, cardio } = data;
  const sections = {
    Strength: (
      <Progress stats={stats} settings={settings} today={today} save={save} />
    ),
    Cardio: (
      <CardioProgress rows={cardio} unit={settings.distance} today={today} />
    ),
    Body: <Body unit={settings.weight} />,
    Recovery: <RecoveryPanel />,
  };
  const ordered = completed;
  const active =
    page === "Workout"
      ? draft
      : page === "History"
        ? ordered.find((w) => w.id === detail)
        : undefined;
  function review(id?: string) {
    go("History");
    open(id);
  }
  const routine =
    routines.find((r) => r.id === (draft?.routineId ?? settings.routineId)) ??
    routines[0];
  const history =
    page === "History" && !active
      ? [
          ...ordered.map((w) => ({
            date: w.localDate,
            title: w.name,
            detail:
              "Strength · " +
              new Date(w.startedAt).toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
              }),
            strength: true,
            exercises: w.entries?.map((e) => e.exercise.name).join(" "),
            id: w.id,
          })),
          ...cardio.map((c) => ({
            date: c.localDate,
            title: cardioTitle(c),
            detail:
              fmt(c.durationSeconds / 60) +
              " min" +
              (c.workoutId ? " (linked)" : ""),
            id: c.id,
          })),
        ].sort((a, b) => b.date.localeCompare(a.date))
      : [];
  const last = ordered[0];
  const title = draft?.name || routine.name;

  const compact =
    routines.length <= 5 && routines.every((r) => r.name.length <= 5);
  const split = (
    <div
      className={compact ? "split" : "split namedDays"}
      style={{
        gridTemplateColumns: !compact
          ? undefined
          : "repeat(" + routines.length + ",minmax(0,1fr))",
      }}
    >
      {routines.map((r) => (
        <button
          key={r.id}
          aria-pressed={(!draft || !!draft.routineId) && r.id === routine.id}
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
    <button className="row w-full" onClick={() => showCardio("new")}>
      <span className="tile text-cyan">
        <Activity />
      </span>
      <span className="flex-1 text-left">
        <b>Log cardio</b>
        <small>
          {cardio.length
            ? fmt(
                cardio.reduce((total, c) => total + c.durationSeconds, 0) / 60,
              ) + " min logged in total"
            : "Track a standalone session"}
        </small>
      </span>
      <Plus className="text-cyan" />
    </button>
  );
  const records = page === "Home" && (
    <div className="row">
      <span className="tile text-orange">
        <Trophy />
      </span>
      <div>
        <b>Personal records</b>
        <RecordList
          events={stats.records
            .filter((r) => r.label !== "Baseline")
            .slice(0, 1)}
          fallback={
            stats.lifts.length
              ? "No records yet"
              : "Log a lift to set your baseline"
          }
        />
      </div>
    </div>
  );
  return (
    <>
      <main>
        <header className="flex justify-between items-center">
          <button className="brand" onClick={() => go("Home")}>
            <img src={import.meta.env.BASE_URL + "forge-180.png"} alt="" />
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
            {due(settings, today.getTime()) && (
              <button
                className="row text-lime"
                onClick={() => {
                  go("Settings");
                  requestAnimationFrame(() =>
                    document.getElementById("storage")?.scrollIntoView(),
                  );
                }}
              >
                Backup due &middot; Open data and storage
              </button>
            )}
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
                  <h2 className={title.length > 6 ? "longName" : ""}>
                    {title}
                  </h2>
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
                <Daily
                  date={localDate(today)}
                  open={() => {
                    chooseSection("Recovery");
                    go("Progress");
                  }}
                />
              </section>
            </div>
          </div>
        ) : (
          <div className="grid gap-4">
            <h1>{page}</h1>
            {active && (
              <Session
                key={active.id}
                program={program}
                workout={active}
                settings={settings}
                unit={settings.weight}
                history={ordered}
                records={stats.records}
                exit={(id) => {
                  if (page === "Workout" && !id) go("Workout");
                  else review(id);
                }}
              />
            )}
            {page === "Workout" && !draft && (
              <>
                <section className="grid gap-4">
                  <label>
                    Training program
                    <select
                      value={program}
                      onChange={(ev) => {
                        const next = ev.target.value as Program;
                        save(() => activate(next));
                      }}
                    >
                      {Object.entries(programs).map(([id, name]) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>Choose a routine</label>
                  <h2>{routine.name}</h2>
                  {split}
                  {launch}
                  <button
                    className="secondary"
                    onClick={() => save(() => start())}
                  >
                    Start empty workout
                  </button>
                </section>
                <Routines rows={routines} start={(r) => save(() => start(r))} />
                <button className="secondary" onClick={() => browse(true)}>
                  Exercise library
                </button>
              </>
            )}
            {page === "Workout" && !draft && log}
            {page === "History" && !active && (
              <History
                items={history}
                review={(id) => {
                  const c = cardio.find((r) => r.id === id);
                  if (c) showCardio(c);
                  else review(id);
                }}
              />
            )}
            {page === "Progress" && (
              <>
                <div className="progressNav">
                  {(Object.keys(sections) as (keyof typeof sections)[]).map(
                    (k) => (
                      <button
                        key={k}
                        data-section={k}
                        aria-pressed={section === k}
                        onClick={() => chooseSection(k)}
                      >
                        {k}
                      </button>
                    ),
                  )}
                </div>
                {sections[section]}
                {(section === "Strength" || section === "Cardio") && log}
              </>
            )}
            {page === "Settings" && (
              <>
                <section className="grid gap-4">
                  <h2>Workout defaults</h2>
                  <label>
                    Weekly strength goal
                    <select
                      value={settings.weeklyGoal}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        save(() => changeWeeklyGoal(n));
                      }}
                    >
                      {Array.from(
                        { length: Math.max(14, settings.weeklyGoal) },
                        (_, i) => (
                          <option key={i} value={i + 1}>
                            {i + 1} {i ? "sessions" : "session"}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                  <label>
                    Distance unit
                    <select
                      value={settings.distance}
                      onChange={(e) =>
                        save(() =>
                          distanceUnit(e.target.value === "km" ? "km" : "mi"),
                        )
                      }
                    >
                      <option>mi</option>
                      <option>km</option>
                    </select>
                  </label>
                  <p>
                    {settings.weeklyGoal} workouts per week · {settings.weight}{" "}
                    · {settings.distance}
                  </p>
                  <label>
                    Default weight unit
                    <select
                      value={settings.weight}
                      onChange={(ev) => {
                        const unit = ev.target.value === "kg" ? "kg" : "lb";
                        save(() => changeUnit(unit));
                      }}
                    >
                      <option>lb</option>
                      <option>kg</option>
                    </select>
                  </label>
                  <button className="secondary" onClick={() => browse(true)}>
                    Exercise library
                  </button>
                  <RestSettings key={restKey} settings={settings} />
                </section>
                <DataStorage
                  settings={settings}
                  refresh={() => refresh((k) => k + 1)}
                />
              </>
            )}
          </div>
        )}
        {library && <Library close={() => browse(false)} />}
        {modal && (
          <CardioDialog
            row={modal === "new" ? undefined : modal}
            unit={settings.distance}
            close={() => showCardio(undefined)}
            save={async (c) => {
              await writeCardio(modal === "new" ? undefined : modal, c);
              if (modal === "new") go("History");
            }}
          />
        )}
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
    .register(import.meta.env.BASE_URL + "sw.js", {
      scope: import.meta.env.BASE_URL,
    })
    .catch(() =>
      window.alert("Offline setup failed. Reload while connected to retry."),
    );
