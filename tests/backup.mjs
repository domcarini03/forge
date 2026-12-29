import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

async function settings(browser, url) {
  const p = await browser.newPage({ viewport: { width: 320, height: 760 } });
  p.setDefaultTimeout(7000);
  p.on("pageerror", console.error);
  await p.goto(url);
  await p.getByRole("button", { name: "Settings", exact: true }).click();
  await p.getByText("Data and storage", { exact: true }).waitFor();
  return p;
}
async function download(p, name) {
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    p.getByRole("button", { name, exact: true }).click(),
  ]);
  return readFile(await file.path());
}
async function save(p) {
  const contents = await download(p, "Download backup");
  await p.locator(".storageStatus").filter({ hasText: "Generated" }).waitFor();
  return JSON.parse(contents);
}
async function readDB(p) {
  return p.evaluate(async () => {
    const db = await new Promise((ok, fail) => {
      const req = indexedDB.open("forge");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => fail(req.error);
    });
    const data = {};
    for (const name of db.objectStoreNames) {
      const rows = await new Promise((ok, fail) => {
        const r = db.transaction(name).objectStore(name).getAll();
        r.onsuccess = () => ok(r.result);
        r.onerror = () => fail(r.error);
      });
      if (name === "photos")
        for (const photo of rows) {
          photo.bytes = photo.imageBlob.size;
          photo.base64 = btoa(
            String.fromCharCode(
              ...new Uint8Array(await photo.imageBlob.arrayBuffer()),
            ),
          );
          delete photo.imageBlob;
        }
      data[name] = rows;
    }
    db.close();
    return data;
  });
}
export async function backup(browser, url) {
  const source = await settings(browser, url);
  await source.getByLabel("Backup reminder").selectOption("7");
  await source.getByRole("button", { name: "Home", exact: true }).click();
  await source.getByText(/Backup due/).click();
  await source.evaluate(async () => {
    const db = await new Promise((ok) => {
      const req = indexedDB.open("forge");
      req.onsuccess = () => ok(req.result);
    });
    const canvas = document.createElement("canvas");
    canvas.width = 40;
    canvas.height = 20;
    const imageBlob = await new Promise((ok) =>
      canvas.toBlob(ok, "image/jpeg"),
    );
    const tx = db.transaction([...db.objectStoreNames], "readwrite");
    const put = (name, obj) => tx.objectStore(name).put(obj);
    const localDate = "2025-03-12",
      exercise = {
        id: "mine",
        name: "Cable row",
        primaryMuscle: "Back",
        secondaryMuscles: ["Biceps"],
        mode: "weighted",
        equipment: "Cable",
        createdAt: 1,
        archived: false,
      };
    put("exercises", exercise);
    put("routines", {
      id: "push",
      program: "original",
      name: "My split",
      position: 0,
      muscles: ["Back"],
      items: [
        { exerciseId: "mine", exercise, targetSets: 2, repRange: [8, 12] },
      ],
    });
    const set = {
      id: "set",
      workoutExerciseId: "entry",
      sortOrder: 0,
      type: "working",
      completed: true,
      unit: "kg",
      load: 50,
      reps: 8,
      completedAt: 110,
    };
    put("workouts", {
      id: "A",
      name: ' =Danger,"quoted"\nline',
      localDate,
      startedAt: 100,
      finishedAt: 200,
      state: "completed",
      routineId: "push",
      entries: [{ id: "entry", exercise, sets: [set] }],
    });
    put("workoutExercises", {
      id: "legacy",
      workoutId: "A",
      exerciseId: "mine",
      sortOrder: 1,
    });
    put("sets", { ...set, id: "other", workoutExerciseId: "legacy" });
    put("cardio", {
      id: "run",
      localDate,
      type: "Outdoor run",
      distanceUnit: "km",
      distance: 5,
      durationSeconds: 1500,
      workoutId: "A",
    });
    put("workouts", {
      id: "B",
      name: "Draft",
      localDate,
      state: "draft",
      startedAt: 300,
      revision: 8,
      timer: { startedAt: 400, endsAt: 6400, seconds: 6, pausedMs: 2000 },
      entries: [
        {
          id: "draftEntry",
          exercise,
          sets: [
            {
              id: "draftSet",
              type: "working",
              completed: false,
              sortOrder: 0,
              workoutExerciseId: "draftEntry",
              unit: "lb",
            },
          ],
        },
      ],
      cardio: [
        {
          id: "ride",
          type: "Cycling",
          localDate,
          durationSeconds: 120,
          workoutId: "B",
        },
      ],
    });
    put("goals", {
      id: "goal",
      exerciseId: "mine",
      targetLoad: 80,
      targetReps: 6,
      unit: "kg",
      archived: false,
    });
    put("measurements", {
      id: "m",
      kind: "Arms",
      value: 35,
      unit: "cm",
      localDate,
    });
    put("photos", {
      id: "p",
      view: "Front",
      imageBlob,
      mimeType: imageBlob.type,
      localDate,
    });
    put("recovery", {
      id: "r",
      localDate,
      energy: 4,
      muscleGroups: ["Back"],
      notes: "@note",
    });
    await new Promise((ok, fail) => {
      tx.oncomplete = ok;
      tx.onabort = fail;
    });
    db.close();
  });
  const original = await readDB(source);
  const file = await save(source);
  assert.deepEqual(file.data, original);
  assert.equal(
    (await readDB(source)).settings[0].backupTimestamp,
    file.createdAt,
  );
  for (const name of [
    "workouts",
    "sets",
    "cardio",
    "measurements",
    "goals",
    "recovery",
  ]) {
    await source.getByLabel("CSV records").selectOption(name);
    const csv = (await download(source, "Download CSV")).toString();
    assert(
      csv.startsWith("\uFEFF") &&
        csv.includes("\r\n") &&
        !csv.includes(file.data.photos[0].base64),
    );
    if (name === "workouts")
      assert(csv.includes('"\' =Danger,""quoted""\nline"'));
    if (name === "recovery") assert(csv.includes("'@note"));
    if (name === "sets")
      assert(csv.includes("110.231131") && csv.includes("draftSet"));
    if (name === "cardio")
      assert(csv.includes("3.106856") && csv.includes("ride"));
  }
  await source.close();
  const p = await settings(browser, url);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const choose = async (data) =>
    p
      .getByLabel("Choose backup")
      .setInputFiles({
        name: "file.json",
        mimeType: "application/json",
        buffer: Buffer.from(
          typeof data === "string" ? data : JSON.stringify(data),
        ),
      });
  const preview = async (data) => {
    await choose(data);
    await p.getByText("Import preview", { exact: true }).waitFor();
  };
  const replace = async (accept = true) => {
    await p.getByLabel("Import mode").selectOption("replace");
    p.once("dialog", (d) => (accept ? d.accept() : d.dismiss()));
    await click("Replace all data");
  };
  const done = () =>
    p
      .locator(".storageStatus")
      .filter({ hasText: "Restore complete" })
      .waitFor();
  const empty = await readDB(p);
  for (const alter of [
    () => "{",
    (d) => {
      d.version = 99;
    },
    (d) => {
      d.schemaVersion = 99;
    },
    (d) => {
      d.data.goals[0].exerciseId = "missing";
    },
    (d) => {
      d.data.workouts[0].entries[0].sets[0].workoutExerciseId = "bad";
    },
    (d) => {
      d.data.cardio[0].workoutId = "B";
    },
    (d) => {
      d.data.recovery[0].energy = 8;
    },
    (d) => {
      d.data.photos[0].base64 = "AAA=";
    },
    (d) => {
      delete d.data.measurements;
    },
    (d) => {
      d.data.routines.push(d.data.routines[0]);
    },
  ]) {
    const copy = structuredClone(file);
    await choose(alter(copy) ?? copy);
    await p.locator(".storage [role=alert]").waitFor();
    assert.equal(
      await p.getByText("Import preview", { exact: true }).count(),
      0,
    );
    assert.deepEqual(await readDB(p), empty);
  }
  await preview(file);
  for (const width of [320, 390, 1280, 390]) {
    await p.setViewportSize({ width, height: 810 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "storage layout " + width,
    );
  }
  await replace(false);
  assert.deepEqual(await readDB(p), empty);
  await replace();
  await done();
  assert.deepEqual(await readDB(p), original);
  await p.reload();
  await click("Settings");
  for (const failure of ["abort", "quota"]) {
    const changed = structuredClone(file);
    changed.data.workouts[0].name = "Should roll back";
    await preview(changed);
    await p.evaluate((failure) => {
      const add = IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add = function (...args) {
        if (this.name === "photos") {
          IDBObjectStore.prototype.add = add;
          if (failure === "abort") this.transaction.abort();
          else throw new DOMException("Storage full", "QuotaExceededError");
        }
        return add.apply(this, args);
      };
    }, failure);
    await replace();
    await p.locator(".storage [role=alert]").waitFor();
    assert.deepEqual(await readDB(p), original);
    await click("Cancel import");
  }
  const legacy = structuredClone(file);
  legacy.version = 1;
  legacy.schemaVersion = legacy.data.settings[0].schemaVersion = 3;
  const photo = legacy.data.photos[0];
  photo.dataUrl = "data:image/jpeg;base64," + photo.base64;
  delete photo.base64;
  delete photo.bytes;
  await preview(legacy);
  await replace();
  await done();
  assert.deepEqual(await readDB(p), original);
  const merge = structuredClone(file);
  merge.data.workouts[0].name = "Different";
  merge.data.measurements.push({ ...merge.data.measurements[0], id: "new" });
  merge.counts.measurements++;
  for (let i = 0; i < 2; i++) {
    await preview(merge);
    await click("Merge backup");
    await done();
    const expected = structuredClone(original);
    expected.measurements = merge.data.measurements;
    assert.deepEqual(await readDB(p), expected);
  }
  await p.close();
  console.log(
    "Private full backup, all stores, CSV, migration, duplicate imports, cancellation, quota and abort rollback passed",
  );
}
