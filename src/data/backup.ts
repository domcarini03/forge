import { db } from "./store";
import { check, names, validate, type Tables } from "./backupSchema";
import type { Exercise, ProgressPhoto } from "./models";

const stores = names.map((n) => db.table(n));
async function readTables(includePhotos = true) {
  const entries = await Promise.all(
    names.map(async (n) => [
      n,
      n === "photos" && !includePhotos ? [] : await db.table(n).toArray(),
    ]),
  );
  const data = Object.fromEntries(entries) as Tables;
  // Early snapshots did not store every field. Complete only detached copies,
  // preserving historical IDs and keeping unlisted exercises archived.
  const known = new Set(data.exercises.map((e) => e.id));
  function snapshotExercise(e: Exercise) {
    const legacy = e.primaryMuscle === undefined;
    e.primaryMuscle ??= "Unspecified";
    e.secondaryMuscles ??= [];
    e.createdAt ??= 0;
    e.archived ??= false;
    if (legacy && !known.has(e.id) && !e.id.startsWith("forge/")) {
      data.exercises.push({ ...e, archived: true });
      known.add(e.id);
    }
  }
  for (const e of data.exercises) snapshotExercise(e);
  for (const r of data.routines)
    for (const item of r.items) snapshotExercise(item.exercise);
  for (const w of data.workouts)
    for (const e of w.entries ?? []) {
      snapshotExercise(e.exercise);
      e.sets.forEach((s, index) => {
        s.workoutExerciseId ??= e.id;
        s.sortOrder ??= index;
      });
    }
  for (const settings of data.settings) settings.theme ??= "dark";
  return data;
}
export const snapshot = (includePhotos = true) =>
  db.transaction("r", stores, () => readTables(includePhotos));
export async function inventory() {
  return db.transaction("r", stores, async () => {
    const counts = Object.fromEntries(
      await Promise.all(names.map(async (n) => [n, await db.table(n).count()])),
    ) as Record<keyof Tables, number>;
    return {
      ...counts,
      ...nested(await db.workouts.toArray()),
    };
  });
}
function nested(workouts: Tables["workouts"]) {
  let entries = 0,
    segments = 0,
    draftCardio = 0,
    drafts = 0;
  for (const w of workouts) {
    if (w.state === "draft") drafts++;
    draftCardio += w.cardio?.length ?? 0;
    for (const e of w.entries ?? []) {
      entries++;
      segments += e.sets.length;
    }
  }
  return { drafts, entries, segments, draftCardio };
}
export function counts(t: Tables) {
  return {
    ...(Object.fromEntries(names.map((n) => [n, t[n].length])) as Record<
      keyof Tables,
      number
    >),
    ...nested(t.workouts),
  };
}
function retired(t: Tables) {
  const ids = new Set(t.routines.map((r) => r.id));
  return [
    ...new Set(
      t.workouts.flatMap((w) =>
        w.routineId && !ids.has(w.routineId) ? [w.routineId] : [],
      ),
    ),
  ];
}
function encode(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(Error("Could not read a photo."));
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.readAsDataURL(blob);
  });
}
async function verifyImage(p: ProgressPhoto) {
  const signature = new Uint8Array(
    await p.imageBlob.slice(0, 12).arrayBuffer(),
  );
  const type =
    signature[0] === 255 && signature[1] === 216
      ? "image/jpeg"
      : signature[0] === 137 && signature[1] === 80
        ? "image/png"
        : String.fromCharCode(...signature.slice(8)) === "WEBP"
          ? "image/webp"
          : "";
  check(
    type === p.mimeType && p.imageBlob.type === type,
    "Photo format does not match its label.",
  );
  const url = URL.createObjectURL(p.imageBlob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
  } catch {
    throw Error("Could not decode a backup photo.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function generate() {
  const data = await snapshot();
  const createdAt = Date.now(),
    retiredRoutineIds = retired(data);
  validate(data, retiredRoutineIds);
  const photos = [];
  for (const p of data.photos) {
    await verifyImage(p);
    const { imageBlob, ...meta } = p;
    photos.push({
      ...meta,
      bytes: imageBlob.size,
      base64: await encode(imageBlob),
    });
  }
  const file = {
    format: "FORGE",
    version: 2,
    schemaVersion: 4,
    createdAt,
    retiredRoutineIds,
    counts: counts(data),
    data: { ...data, photos },
  };
  return {
    blob: new Blob([JSON.stringify(file)], { type: "application/json" }),
    createdAt,
  };
}
export type Preview = { data: Tables; createdAt: number; version: number };
export async function parseBackup(file: Blob): Promise<Preview> {
  let doc;
  try {
    doc = JSON.parse(await file.text(), (key, value) => {
      check(
        !["__proto__", "constructor", "prototype"].includes(key),
        "Invalid property.",
      );
      return value;
    });
  } catch {
    throw Error("Cannot read this file as FORGE JSON.");
  }
  check(doc?.format === "FORGE", "Select a FORGE backup file.");
  check(
    doc.version === 1 || doc.version === 2,
    "Unsupported backup version. Update FORGE or select another file.",
  );
  check(
    doc.schemaVersion === 4 || (doc.version === 1 && doc.schemaVersion === 3),
    "Unsupported database schema.",
  );
  check(
    Number.isSafeInteger(doc.createdAt) &&
      doc.createdAt > 0 &&
      doc.createdAt <= 8640000000000000,
    "Invalid generation date.",
  );
  const t: Tables = doc.data;
  check(
    t &&
      names.every((n) => Array.isArray(t[n])) &&
      t.settings.length === 1 &&
      t.settings[0]?.schemaVersion === doc.schemaVersion,
    "Missing records or inconsistent schema.",
  );
  // Version 1 uses photo data URLs and the pre-index schema. Schema 4 only adds indexes.
  if (doc.version === 1) {
    t.settings[0].schemaVersion = 4;
    doc.retiredRoutineIds ??= retired(t);
  }
  for (const p of doc.data.photos) {
    if (doc.version === 1) {
      const prefix = "data:" + p.mimeType + ";base64,";
      check(
        typeof p.dataUrl === "string" && p.dataUrl.startsWith(prefix),
        "Invalid legacy photo.",
      );
      p.base64 = p.dataUrl.slice(prefix.length);
      delete p.dataUrl;
    }
    check(
      typeof p.base64 === "string" && p.base64.length > 0,
      "Missing photo data.",
    );
    let raw;
    try {
      raw = atob(p.base64);
    } catch {
      throw Error("Invalid photo encoding.");
    }
    check(doc.version === 1 || raw.length === p.bytes, "Photo size mismatch.");
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = raw.charCodeAt(i);
    p.imageBlob = new Blob([bytes], { type: p.mimeType });
    delete p.bytes;
    delete p.base64;
  }
  validate(t, doc.retiredRoutineIds);
  if (doc.version === 2)
    for (const [key, n] of Object.entries(counts(t)))
      check(doc.counts?.[key] === n, "Incorrect record counts.");
  for (const p of t.photos) await verifyImage(p);
  return { data: t, createdAt: doc.createdAt, version: doc.version };
}
export async function restore(preview: Preview, replace: boolean) {
  const incoming = preview.data;
  validate(incoming, retired(incoming));
  return db.transaction("rw", stores, async () => {
    const local = replace ? incoming : await readTables();
    const existingDraft = local.workouts.some((w) => w.state === "draft");
    const days = new Set(local.recovery.map((r) => r.localDate));
    const added = {} as Tables;
    const merged = {} as Tables;
    let written = 0,
      skipped = 0;
    for (const n of names) {
      const seen = new Set(local[n].map((r) => r.id));
      const rows = incoming[n].filter((r) => {
        if (replace) return true;
        if (seen.has(r.id)) return false;
        if ("state" in r && r.state === "draft" && existingDraft) return false;
        if (n === "recovery" && "localDate" in r && days.has(r.localDate))
          return false;
        return true;
      });
      Object.assign(added, { [n]: rows });
      Object.assign(merged, { [n]: replace ? rows : [...local[n], ...rows] });
      written += rows.length;
      skipped += incoming[n].length - rows.length;
    }
    validate(merged, retired(merged));
    // No external awaits or caught write errors inside this transaction.
    if (replace) for (const store of stores) await store.clear();
    for (const n of names)
      if (added[n].length) await db.table(n).bulkAdd(added[n]);
    return { written, skipped };
  });
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  try {
    a.click();
  } finally {
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}
