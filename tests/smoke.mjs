import { readiness } from "./readiness.mjs";
import { backup } from "./backup.mjs";
import { personal } from "./personal.mjs";
import { cardio } from "./cardio.mjs";
import { programs } from "./programs.mjs";
import { migration } from "./migration.mjs";
import { phase3 } from "./phase3.mjs";
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
await readiness();
if (process.argv.includes("--readiness")) process.exit(0);
const server = await preview({
  configFile: false,
  base: "/forge/",
  preview: { host: "127.0.0.1", port: 0 },
});
let browser;
try {
  browser = await chromium.launch({ channel: "msedge" });
  await backup(browser, server.resolvedUrls.local[0]);
  await personal(browser, server.resolvedUrls.local[0]);
  await cardio(browser, server.resolvedUrls.local[0]);
  await migration(browser, server.resolvedUrls.local[0]);
  const page = await browser.newPage();
  page.on("pageerror", console.error);
  page.on("requestfailed", (r) => console.log(r.url()));
  page.setDefaultTimeout(6000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  await page.goto(server.resolvedUrls.local[0]);
  await see("No workouts yet");
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await click("Pull");
  await click("Start Workout");
  await see("Saved draft");
  await page.context().setOffline(true);
  await page.reload();
  await click("Resume Workout");
  await see("Pull");
  page.on("dialog", (d) => d.accept());
  await click("Discard draft");
  await see("Choose a routine");
  await page.getByText("Log cardio", { exact: true }).first().click();
  await page.getByLabel("Minutes", { exact: true }).fill("12");
  await click("Save cardio");
  await see("Treadmill");
  await click("Progress");
  await see("Personal records");
  await see("Log a working set to unlock exercise charts and favorites.");
  await click("Settings");
  await see("Workout defaults");
  await click("Home");
  await see("12 min logged in total");
  await click("Start Workout");
  const fit = async () => {
    for (const width of [320, 390, 1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      assert(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll(".fields input,.check")].every(
              (e) => e.offsetWidth >= 44 && e.offsetHeight >= 44,
            ),
        ),
        "fit at " + width,
      );
    }
  };
  const choose = async (query, re) => {
    await page.getByLabel("Search exercises").fill(query);
    await page.getByRole("button", { name: re }).first().click();
  };
  const add = async (query, re) => {
    await click("Add exercise");
    await choose(query, re);
  };
  await add("bench press dumbbell", /^Bench Press Chest · Dumbbell/);
  const fill = (name, value) =>
    page
      .getByRole("spinbutton", { name, exact: true })
      .last()
      .fill(String(value));
  await fill("Weight", 25);
  await fill("Reps", 10);
  await fill("RPE", 8);
  await click("Complete set 1");
  await click("Add set");
  await fill("Weight", 5);
  await fill("Reps", 5);
  await page.getByLabel("Set type").last().selectOption("warm-up");
  await click("Complete set 2");
  await page.locator("summary").click();
  await page.getByLabel("Notes").fill("Offline check");
  await see("Saved draft");
  await fit();
  await page.reload();
  await click("Resume Workout");
  await see("2 completed · 500 lb volume");
  await click("Add set");
  await page.getByLabel("Weight unit").last().selectOption("kg");
  await fill("Weight", 10);
  await fill("Reps", 5);
  await see("2 completed · 500 lb volume");
  await click("Complete set 3");
  await see("3 completed · 720.46 lb volume");
  await click("Delete set 3");
  await see("2 completed · 500 lb volume");
  await click("Add set");
  await add("plank", /^Plank Core/);
  await fill("Seconds", 45);
  const complete = () =>
    page
      .getByRole("button", { name: "Complete set 1", exact: true })
      .last()
      .click();
  await complete();
  await add("assisted pull", /^Assisted Pull-up/);
  await fill("Assist", 40);
  await fill("Reps", 6);
  await complete();
  await add("pushup", /^Push-up/);
  await fill("Reps", 8);
  await complete();
  await see("5 completed · 500 lb volume");
  await click("Options for Push-up");
  await click("Up");
  await click("Add exercise");
  await click("Create custom");
  await page.getByLabel("Exercise name").fill("Test row");
  await click("Save exercise");
  await click("Options for Test row");
  await page.getByRole("button", { name: "Replace" }).last().click();
  await choose("back squat", /^Back Squat/);
  await click("Options for Back Squat");
  await page.getByRole("button", { name: "Remove" }).last().click();
  await see("Saved draft");
  await click("Finish");
  await see("Offline check");
  assert.equal(await page.getByText(/^Set \d+ ·/).count(), 5);
  await see("Set 1 · 25 lb × 10 reps · RPE 8");
  await page.reload();
  await see("1");
  await click("Settings");
  await page.getByLabel("Default weight unit").selectOption("kg");
  await see("5 workouts per week · kg · mi");
  await page.getByLabel("Default weight unit").selectOption("lb");
  await see("5 workouts per week · lb · mi");
  await page.locator("nav").getByText("History").click();
  const open = () =>
    page.getByRole("button", { name: /Pull .*Strength/ }).click();
  await open();
  await click("Edit workout");
  await page.getByRole("spinbutton", { name: "Weight" }).first().fill("30");
  await click("Save changes");
  await see("Set 1 · 30 lb × 10 reps · RPE 8");
  await click("Workout");
  await click("Start empty workout");
  await add("bench press dumbbell", /^Bench Press Chest · Dumbbell/);
  await click("Copy targets");
  await see("0 completed · 0 lb volume");
  await click("Complete set 1");
  await see("1 completed · 600 lb volume");
  await click("Discard draft");
  await click("Progress");
  await page.getByLabel("Search logged exercises").fill("bench");
  await page.getByRole("button", { name: /Favorite/ }).click();
  await page.getByLabel("Chart metric").selectOption("Estimated 1RM");
  await page.getByText(/Epley estimate/).waitFor();
  await click("7D");
  await click("Monthly volume");
  await fit();
  await page
    .getByLabel("Goal exercise")
    .selectOption({ label: "Bench Press \u00b7 Dumbbell" });
  await page.locator('[name="load"]').fill("60");
  await page.locator('[name="count"]').fill("10");
  await click("Add goal");
  await page.getByText(/50%/).waitFor();
  await click("Edit goal");
  await page.locator('[name="load"]').fill("30");
  await click("Save goal");
  await page.getByText(/100%/).waitFor();
  await page.reload();
  await click("Progress");
  await see("\u2605 Favorite");
  await page.getByText(/100%/).waitFor();
  await click("Archive");
  await click("View archived");
  await see("Restore");
  await click("Restore");
  await click("Workout");
  await click("Start empty workout");
  await add("bench press dumbbell", /^Bench Press Chest/);
  await fill("Weight", 30);
  await fill("Reps", 11);
  await click("Complete set 1");
  await click("Finish");
  await see("Rep PR");
  await click("Progress");
  await page.getByText("Progression suggestions", { exact: true }).click();
  await page.getByLabel("Target reps per set").fill("10");
  await page.getByLabel(/Smallest increase/).fill("2.5");
  await click("Enable suggestions");
  await page.getByText(/Consider 32.5 lb/).waitFor();
  await page.getByRole("button", { name: /Flag discomfort/ }).click();
  await see("All suggestions paused.");
  await page.reload();
  await click("Progress");
  await see("All suggestions paused.");
  await click("History");
  await page
    .getByRole("button", { name: /Strength/ })
    .first()
    .click();
  await see("Rep PR");
  await click("Edit workout");
  await fill("Reps", 9);
  await click("Save changes");
  await see("Set 1 \u00b7 30 lb \u00d7 9 reps");
  assert.equal(await page.getByText("Rep PR", { exact: true }).count(), 0);
  await click("Delete workout");
  await click("Workout");
  await click("Exercise library");
  await click("Edit Test row");
  await page.getByLabel("Exercise name").fill("Renamed row");
  await click("Save exercise");
  await see("Renamed row");
  await click("Close library");
  await click("History");
  await open();
  await click("Delete workout");
  await click("Progress");
  await page.getByText(/No qualifying set/).waitFor();
  await click("Home");
  await see("No workouts yet");
  await see("12 min logged in total");
  console.log(
    "Exercise selection, editing, draft recovery, volume, completion, previous performance and history passed",
  );
  console.log(
    "Layout, navigation, offline reload, draft recovery and cardio passed",
  );
  await phase3(page, click, see, choose, fit);
  await programs(page, click, see, choose, fit);
  await click("Settings");
  await click("Download backup");
  await page
    .locator(".storageStatus")
    .filter({ hasText: "Generated" })
    .waitFor();
} finally {
  await browser?.close();
  await server.close();
}
