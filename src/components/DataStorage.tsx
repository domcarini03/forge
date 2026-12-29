import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Database, Download } from "lucide-react";
import { db, localDate } from "../data/store";
import {
  counts,
  inventory,
  download,
  generate,
  parseBackup,
  restore,
  snapshot,
  type Preview,
} from "../data/backup";
import { labels, names } from "../data/backupSchema";
import { csv, exportsList, type ExportName } from "../data/csv";
import type { Settings } from "../data/models";
import "./storage.css";

export function due(s: Settings, now: number) {
  return (
    !!s.reminderDays &&
    (!s.backupTimestamp || now - s.backupTimestamp >= s.reminderDays * 86400000)
  );
}
function size(n: number) {
  return n < 1048576
    ? Math.ceil(n / 1024) + " KB"
    : (n / 1048576).toFixed(1) + " MB";
}
function Summary({ values }: { values: ReturnType<typeof counts> }) {
  return (
    <dl>
      {names
        .filter((n) => !["workoutExercises", "sets"].includes(n))
        .map((n) => (
          <div key={n}>
            <dt>{labels[n]}</dt>
            <dd>{values[n]}</dd>
          </div>
        ))}
      <div>
        <dt>Exercise entries</dt>
        <dd>{values.entries + values.workoutExercises}</dd>
      </div>
      <div>
        <dt>Set rows</dt>
        <dd>{values.segments + values.sets}</dd>
      </div>
      <div>
        <dt>Draft cardio</dt>
        <dd>{values.draftCardio}</dd>
      </div>
      <div>
        <dt>Active drafts</dt>
        <dd>{values.drafts}</dd>
      </div>
    </dl>
  );
}
export function DataStorage({
  settings,
  refresh,
}: {
  settings: Settings;
  refresh: () => void;
}) {
  const stats = useLiveQuery(inventory);
  const [usage, estimate] = useState<StorageEstimate>();
  const [preview, show] = useState<Preview>(),
    [replace, mode] = useState(false);
  const [exportType, select] = useState<ExportName>("workouts");
  const [busy, lock] = useState(""),
    [message, tell] = useState(""),
    [error, fail] = useState("");
  const [file, keep] = useState<{ url: string; name: string }>();
  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then(estimate)
      .catch(() => estimate(undefined));
  }, [stats]);
  useEffect(
    () => () => {
      if (file) URL.revokeObjectURL(file.url);
    },
    [file],
  );
  async function run(task: string, action: () => Promise<void>) {
    if (busy) return;
    lock(task);
    tell("");
    fail("");
    try {
      await action();
    } catch (e) {
      fail(
        e instanceof Error && e.constructor === Error
          ? e.message
          : "Operation failed. Check available device storage and try again.",
      );
    } finally {
      lock("");
    }
  }
  function backup() {
    run("Generating backup…", async () => {
      const { blob, createdAt } = await generate();
      const name =
        "forge-backup-" +
        new Date(createdAt).toISOString().replaceAll(":", "-") +
        ".json";
      keep({ name, url: URL.createObjectURL(blob) });
      download(blob, name);
      await db.settings.update("local", { backupTimestamp: createdAt });
      tell(
        "Generated " +
          size(blob.size) +
          ". Check that the file was saved in Downloads or Files.",
      );
    });
  }
  return (
    <section className="storage" id="storage">
      <h2 className="flex items-center gap-2">
        <Database className="text-lime" size={20} />
        Data and storage
      </h2>
      <p>
        Clearing website data, changing domains or losing this device can erase
        your records. Save a copy outside this browser.
      </p>
      {usage?.usage !== undefined && (
        <small>
          Estimated site storage · {size(usage.usage)}
          {usage.quota ? " of " + size(usage.quota) : ""}
        </small>
      )}
      {stats && (
        <details>
          <summary>Local records</summary>
          <Summary values={stats} />
        </details>
      )}
      <fieldset disabled={!!busy}>
        <h3>Full backup</h3>
        <p className="privacy">
          Private, unencrypted JSON includes progress photos, notes, drafts and
          settings. Store it somewhere secure.
        </p>
        <small>
          Last generated ·{" "}
          {settings.backupTimestamp
            ? new Date(settings.backupTimestamp).toLocaleString()
            : "Never"}
        </small>
        <button className="primary" onClick={backup}>
          <Download size={18} />
          Download backup
        </button>
        {file && (
          <a className="secondary" href={file.url} download={file.name}>
            Save generated copy again
          </a>
        )}
        <label>
          Backup reminder
          <select
            aria-label="Backup reminder"
            value={settings.reminderDays ?? 0}
            onChange={(e) => {
              const reminderDays = Number(e.target.value);
              run("Saving…", async () => {
                await db.settings.update("local", { reminderDays });
              });
            }}
          >
            <option value="0">Off</option>
            {[7, 14, 30].map((n) => (
              <option key={n} value={n}>
                Every {n} days
              </option>
            ))}
          </select>
        </label>
        <small>
          When due, a reminder appears on Home. Nothing is sent off device.
        </small>
        <h3>Restore from file</h3>
        <label className="secondary picker">
          Choose backup
          <input
            type="file"
            aria-label="Choose backup"
            accept=".json,application/json"
            onChange={(e) => {
              const f = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              if (!f) return;
              show(undefined);
              mode(false);
              run("Checking records and photos…", async () => {
                show(await parseBackup(f));
              });
            }}
          />
        </label>
        {preview && (
          <div className="reviewBackup">
            <h3>Import preview</h3>
            <small>
              Format v{preview.version} ·{" "}
              {new Date(preview.createdAt).toLocaleString()}
            </small>
            <Summary values={counts(preview.data)} />
            <label>
              Import mode
              <select
                aria-label="Import mode"
                value={replace ? "replace" : "merge"}
                onChange={(e) => mode(e.target.value === "replace")}
              >
                <option value="merge">Merge</option>
                <option value="replace">Replace everything</option>
              </select>
            </label>
            {replace ? (
              <p className="text-orange">
                This removes all local records, including photos, goals and the
                current draft. Save a backup first.
              </p>
            ) : (
              <p>
                Merge adds missing IDs. Local settings, matching IDs, an
                existing draft and check-ins on matching dates take priority.
                Use replacement to restore edited preset routines exactly.
              </p>
            )}
            <button
              className={replace ? "secondary text-orange" : "primary"}
              onClick={() => {
                if (
                  replace &&
                  !confirm(
                    "Replace ALL local FORGE data with this backup? This removes local photos, workouts, drafts and settings. This cannot be undone.",
                  )
                )
                  return;
                run("Restoring…", async () => {
                  const { written, skipped } = await restore(preview, replace);
                  show(undefined);
                  keep(undefined);
                  refresh();
                  tell(
                    "Restore complete. " +
                      written +
                      " records written, " +
                      skipped +
                      " skipped.",
                  );
                });
              }}
            >
              {replace ? "Replace all data" : "Merge backup"}
            </button>
            <button
              className="secondary"
              onClick={() => {
                show(undefined);
                fail("");
              }}
            >
              Cancel import
            </button>
          </div>
        )}
        <h3>CSV export</h3>
        <p>
          Private spreadsheet files exclude photos and cannot restore FORGE.
        </p>
        <select
          aria-label="CSV records"
          value={exportType}
          onChange={(e) => select(e.target.value as ExportName)}
        >
          {Object.entries(exportsList).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button
          className="secondary"
          onClick={() =>
            run("Preparing CSV…", async () => {
              download(
                csv(await snapshot(false), exportType),
                "forge-" + exportType + "-" + localDate() + ".csv",
              );
              tell("CSV generated. Check your downloads.");
            })
          }
        >
          Download CSV
        </button>
      </fieldset>
      {(busy || message || error) && (
        <div className="storageStatus" role={error ? "alert" : "status"}>
          {busy || error || message}
        </div>
      )}
    </section>
  );
}
