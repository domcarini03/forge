import { useState, useEffect, useRef } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { timer, remaining } from "../data/training";
import { restSettings } from "../data/store";
import type { Settings, RestTimer } from "../data/models";

export function RestSettings({ settings }: { settings: Settings }) {
  const [s, set] = useState(settings);
  const [message, notify] = useState("");
  function update(p: Partial<Settings>) {
    set({ ...s, ...p });
    notify("");
  }
  return (
    <form
      className="grid gap-3 border-y border-edge py-4"
      onSubmit={async (ev) => {
        ev.preventDefault();
        try {
          await restSettings(s);
          notify("Timer settings saved");
        } catch {
          notify("Unable to save timer settings");
        }
      }}
    >
      <h2>Rest timer</h2>
      {(["autoRest", "roundRest", "vibrate"] as const).map((key, i) => (
        <label className="switch" key={key}>
          <input
            type="checkbox"
            checked={s[key]}
            onChange={(ev) => update({ [key]: ev.target.checked })}
          />
          {
            [
              "Start after completing a set",
              "Wait for a full superset round",
              "Vibrate when supported",
            ][i]
          }
        </label>
      ))}
      <p>Alerts may be unavailable in the background or on a locked iPhone.</p>
      <label>
        Default rest (seconds)
        <input
          type="number"
          required
          min="1"
          max="3600"
          inputMode="numeric"
          value={s.restSeconds || ""}
          onChange={(ev) => update({ restSeconds: Number(ev.target.value) })}
        />
      </label>
      {["Strength", "Hypertrophy", "Muscular endurance"].map((title, i) => (
        <div key={title} className="flex items-end gap-4">
          <label className="flex-1">
            {title} (s)
            <input
              type="number"
              min="1"
              max="3600"
              required
              inputMode="numeric"
              value={s.goalRestPresets[i] || ""}
              onChange={(ev) =>
                update({
                  goalRestPresets: s.goalRestPresets.map((n, j) =>
                    i === j ? Number(ev.target.value) : n,
                  ),
                })
              }
            />
          </label>
          <button
            type="button"
            className="link"
            onClick={() => update({ restSeconds: s.goalRestPresets[i] })}
          >
            Use preset
          </button>
        </div>
      ))}
      <button className="secondary">Save timer settings</button>
      <p role="status">{message}</p>
    </form>
  );
}
export function Rest({
  value: t,
  settings,
  onChange,
}: {
  value?: RestTimer;
  settings: Settings;
  onChange: (t?: RestTimer) => void;
}) {
  const [, tick] = useState(0);
  const notified = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!t || t.pausedMs !== undefined) return;
    function refresh() {
      if (!t) return;
      tick((n) => n + 1);
      if (!remaining(t)) {
        clearInterval(id);
        if (
          notified.current !== t.endsAt &&
          settings.vibrate &&
          Date.now() - t.endsAt < 5000
        )
          navigator.vibrate?.([120, 80, 120]);
        notified.current = t.endsAt;
      }
    }
    const id = setInterval(refresh, 250);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [t, settings.vibrate]);
  if (!t)
    return (
      <button
        className="link"
        onClick={() => onChange(timer(settings.restSeconds))}
      >
        Start rest · {settings.restSeconds}s
      </button>
    );
  const left = Math.ceil(remaining(t) / 1000),
    paused = t.pausedMs !== undefined;
  function adjust(delta: number) {
    if (!t) return;
    const ms = Math.max(0, remaining(t) + delta);
    onChange({
      ...t,
      endsAt: Date.now() + ms,
      pausedMs: paused && ms ? ms : undefined,
    });
  }
  return (
    <div className="rest">
      <strong role="timer">
        {left
          ? Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0")
          : "Done"}
      </strong>
      <button aria-label="Minus 15 seconds" onClick={() => adjust(-15000)}>
        −15
      </button>
      <button
        aria-label={paused ? "Resume rest" : "Pause rest"}
        disabled={!left}
        onClick={() =>
          onChange(
            paused
              ? { ...t, endsAt: Date.now() + remaining(t), pausedMs: undefined }
              : { ...t, pausedMs: remaining(t) },
          )
        }
      >
        {paused ? <Play /> : <Pause />}
      </button>
      <button aria-label="Plus 15 seconds" onClick={() => adjust(15000)}>
        +15
      </button>
      <button
        aria-label="Restart rest"
        onClick={() => onChange(timer(t.seconds))}
      >
        <RotateCcw />
      </button>
      <button aria-label="Skip rest" onClick={() => onChange()}>
        <SkipForward />
      </button>
    </div>
  );
}
