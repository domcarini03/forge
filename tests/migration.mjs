import assert from "node:assert/strict";
export async function migration(browser, url) {
  for (const version of [1, 2, 3]) {
    const page = await browser.newPage();
    page.setDefaultTimeout(6000);
    await page.goto(url + "forge-192.png");
    await page.addScriptTag({ path: "node_modules/dexie/dist/dexie.js" });
    await page.evaluate(async (version) => {
      const db = new Dexie("forge");
      db.version(1).stores({
        routines: "id,position",
        settings: "id",
        workouts: "id,state,localDate",
        cardio: "id,localDate,workoutId",
        exercises: "id",
        workoutExercises: "id,workoutId,exerciseId",
        sets: "id,workoutExerciseId",
        measurements: "id,localDate",
        photos: "id,localDate",
        recovery: "id,localDate",
        goals: "id,exerciseId",
      });
      if (version >= 2) db.version(2).stores({});
      if (version === 3)
        db.version(3).stores({ routines: "id,position,program" });
      await db.settings.add({
        id: "local",
        schemaVersion: version,
        ...(version >= 2
          ? { autoRest: false, roundRest: true, vibrate: false }
          : {}),
        weight: "kg",
        distance: "km",
        weeklyGoal: 4,
        routineId: version === 2 ? "legacy" : "push",
        restSeconds: 75,
        goalRestPresets: [180, 120, 60],
      });
      await db.routines.add({
        id: "push",
        position: 0,
        name: "Push",
        ...(version === 3 ? { program: "original" } : {}),
        items: [],
      });
      const d = new Date();
      const localDate = [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0"),
      ].join("-");
      const entries = [
        {
          id: "old",
          exercise: {
            id: "test",
            name: "Existing exercise",
            mode: "weighted",
            equipment: "Machine",
          },
          sets: [
            {
              id: "s",
              type: "working",
              unit: "kg",
              load: 10,
              reps: 5,
              completed: true,
            },
          ],
        },
      ];
      if (version === 2)
        await db.routines.add({
          id: "legacy",
          position: 1,
          name: "Legacy split",
          items: [
            {
              exercise: entries[0].exercise,
              exerciseId: "test",
              targetSets: 2,
              repRange: [6, 8],
            },
          ],
        });
      await db.workouts.bulkAdd([
        {
          id: "draft",
          state: "draft",
          name: "Existing draft",
          localDate,
          entries,
          startedAt: Date.now(),
        },
        {
          id: "existing",
          state: "completed",
          name: "Existing workout",
          entries,
          localDate,
          startedAt: Date.now() - 5000,
          finishedAt: Date.now(),
        },
      ]);
      if (version === 3) {
        await db.goals.add({
          id: "goal",
          exerciseId: "test",
          targetLoad: 40,
          targetReps: 5,
          unit: "kg",
          archived: false,
        });
        await db.cardio.add({
          id: "cardio",
          type: "Outdoor run",
          durationSeconds: 600,
          localDate,
        });
        await db.measurements.add({
          id: "measure",
          kind: "Chest",
          unit: "in",
          value: 34,
          localDate,
        });
        await db.recovery.add({ id: "recovery", energy: 4, localDate });
        await db.photos.add({
          id: "photo",
          view: "front",
          localDate,
          imageBlob: new Blob(["fixture"]),
          mimeType: "image/jpeg",
        });
      }
      db.close();
    }, version);
    await page.goto(url);
    await page.getByText("Existing workout", { exact: true }).waitFor();
    if (version === 3) {
      const check = await page.evaluate(async () => {
        const db = await new Promise((ok, fail) => {
          const req = indexedDB.open("forge");
          req.onsuccess = () => ok(req.result);
          req.onerror = () => fail(req.error);
        });
        const get = (name, id) =>
          new Promise((ok, fail) => {
            const req = db.transaction(name).objectStore(name).get(id);
            req.onsuccess = () => ok(req.result);
            req.onerror = () => fail(req.error);
          });
        const values = [
          (await get("settings", "local")).schemaVersion,
          (await get("goals", "goal")).targetLoad,
          (await get("cardio", "cardio")).durationSeconds,
          (await get("measurements", "measure")).value,
          (await get("recovery", "recovery")).energy,
          await (await get("photos", "photo")).imageBlob.text(),
        ];
        db.close();
        return values;
      });
      assert.deepEqual(check, [4, 40, 600, 34, 4, "fixture"]);
    }
    await page.getByRole("button", { name: "Progress", exact: true }).click();
    await page.getByText("Unspecified", { exact: true }).waitFor();
    if (version !== 3) {
      await page.getByRole("button", { name: "Settings", exact: true }).click();
      await page.getByRole("button", { name: "Download backup" }).click();
      await page
        .locator(".storageStatus")
        .filter({ hasText: "Generated" })
        .waitFor();
    }
    await page.locator("nav").getByText("Home").click();
    await page.getByText("Resume Workout").click();
    await page.getByText("1 completed · 50 kg volume").waitFor();
    await page.getByText("Start rest · 75s").waitFor();
    await page.getByText("Settings", { exact: true }).click();
    assert.equal(
      await page.getByLabel("Start after completing a set").isChecked(),
      version === 1,
    );
    if (version === 2) {
      await page.getByText("Workout", { exact: true }).click();
      page.once("dialog", (d) => d.accept());
      await page.getByText("Discard draft").click();
      await page.getByText("Start Workout", { exact: true }).click();
      await page.getByText("Target · 6–8 reps").waitFor();
      assert.equal(await page.locator(".set").count(), 2);
    }
    await page.close();
  }
  console.log(
    "Database versions 1 to 3 upgraded to 4 with existing settings, sessions and private records intact",
  );
}
