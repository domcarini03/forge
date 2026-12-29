import assert from "node:assert/strict";
import {
  byActivity,
  runningStats,
  distance,
  pace,
} from "../src/data/cardio.ts";

const a = {
  type: "Outdoor run",
  distance: 1,
  distanceUnit: "mi",
  durationSeconds: 480,
};
const b = {
  ...a,
  distance: 3.218688,
  distanceUnit: "km",
  durationSeconds: 1200,
};
const data = [
  a,
  b,
  { ...a, distance: undefined },
  { ...a, type: "Treadmill" },
  { ...a, type: "Outdoor walk" },
  { ...a, type: "Cycling" },
];
assert.equal(distance(a, "km"), 1.609344);
assert.equal(distance({ ...a, distanceUnit: undefined }, "km"), 0);
const stats = runningStats(data, "mi");
assert.equal(stats.runs.length, 2);
assert.equal(stats.longest, b);
assert.equal(stats.fastest.get("Outdoor run"), a);
assert.equal(pace(stats.pace), "9:20");
assert.equal(byActivity(data, "mi").length, 4);
assert.equal(runningStats([], "km").pace, undefined);
assert.equal(
  runningStats([{ ...a, type: "Treadmill", treadmillMode: "Run" }], "mi").pace,
  480,
);

export async function cardio(browser, url) {
  const page = await browser.newPage({ viewport: { width: 320, height: 740 } });
  page.setDefaultTimeout(6000);
  page.on("dialog", (d) => d.accept());
  page.on("pageerror", console.error);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const dialog = page.getByRole("dialog");
  const field = (name) => dialog.locator('[name="' + name + '"]');
  const fit = async () => {
    for (const width of [320, 390, 1280, 390]) {
      await page.setViewportSize({ width, height: 810 });
      assert(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll("dialog[open]")].every(
              (d) => d.scrollWidth <= d.clientWidth + 1,
            ),
        ),
        "cardio layout " + width,
      );
    }
  };
  await page.goto(url);
  await click("Progress");
  await click("Cardio");
  await see(
    "Log your first cardio session to see duration and distance trends.",
  );
  const log = () =>
    page.getByText("Log cardio", { exact: true }).first().click();
  await log();
  const activity = dialog.getByRole("combobox").first();
  await fit();
  for (const type of [
    "Cycling",
    "Stair climber",
    "Elliptical",
    "Rower",
    "Other",
    "Outdoor walk",
    "Outdoor run",
  ]) {
    await activity.selectOption(type);
    assert.equal(
      await field("distance").count(),
      type === "Stair climber" ? 0 : 1,
    );
    assert.equal(
      await field("level").count(),
      type.startsWith("Outdoor") ? 0 : 1,
    );
  }
  await field("minutes").fill("20");
  await field("distance").fill("2");
  await field("hr").fill("140");
  await field("effort").fill("6");
  await field("notes").fill("Canal");
  await click("Save cardio");
  await see("Outdoor run");
  await page.reload();
  await page.locator("nav").getByText("History").click();
  await page.getByText("Outdoor run", { exact: true }).click();
  await see("Canal");
  await dialog.getByText(/00:20:00/).waitFor();
  await see("140 bpm");
  await click("Edit cardio");
  await field("minutes").fill("18");
  await click("Save cardio");
  await click("Progress");
  await click("Cardio");
  await see("9:00 /mi");
  await click("Monthly");
  await page.getByLabel("Cardio metric").selectOption("Run pace");
  await page.locator(".plot button").last().click();
  await page.getByLabel("Filter activity").selectOption("Outdoor run");
  await click("7D");
  await fit();
  await click("Settings");
  await page.getByLabel("Distance unit").selectOption("km");
  await click("Workout");
  await click("Start empty workout");
  await click("Add cardio");
  await field("mode").selectOption("Run");
  await field("minutes").fill("10");
  await field("distance").fill("2");
  await field("incline").fill("1");
  await click("Save cardio");
  await see("Saved draft");
  await page.reload();
  await click("Resume Workout");
  await page.getByRole("button", { name: /Treadmill run/ }).waitFor();
  await click("Add exercise");
  await page.getByLabel("Search exercises").fill("back squat");
  await page
    .getByRole("button", { name: /^Back Squat/ })
    .first()
    .click();
  await page
    .getByRole("spinbutton", { name: "Weight", exact: true })
    .fill("50");
  await page.getByRole("spinbutton", { name: "Reps", exact: true }).fill("5");
  await click("Complete set 1");
  await click("Finish");
  await see("Incline 1%");
  await page.locator("nav").getByText("History").click();
  await page.getByRole("button", { name: /strength cardio/ }).waitFor();
  await click("Progress");
  await click("Cardio");
  await see("5.22 km");
  await see("5:22 /km");
  await page.locator("nav").getByText("History").click();
  await page.getByText("Treadmill run", { exact: true }).click();
  await click("Delete cardio");
  await click("Progress");
  await see("3.22 km");
  await page.locator("nav").getByText("History").click();
  await page.getByRole("button", { name: /Custom .*Strength/ }).click();
  await click("Edit workout");
  await click("Add cardio");
  await activity.selectOption("Other");
  await field("custom").fill("Ski intervals");
  await field("seconds").fill("45");
  await field("speed").fill("12");
  await field("level").fill("4");
  await click("Save cardio");
  await click("Save changes");
  await see("Ski intervals");
  await see("Resistance / level 4");
  await page.reload();
  await page.locator("nav").getByText("History").click();
  await page.getByText("Ski intervals", { exact: true }).click();
  await click("Edit cardio");
  await field("seconds").fill("55");
  await click("Save cardio");
  await page.getByRole("button", { name: /Custom .*Strength/ }).click();
  await page.getByText(/00:00:55/).waitFor();
  await click("Delete workout");
  await see("Outdoor run");
  assert.equal(
    await page.getByText("Ski intervals", { exact: true }).count(),
    0,
  );
  await page.locator("nav").getByText("History").click();
  await page.getByText("Outdoor run", { exact: true }).click();
  await click("Delete cardio");
  await page.reload();
  await click("Progress");
  await click("Cardio");
  await see(
    "Log your first cardio session to see duration and distance trends.",
  );
  await page.close();
  console.log(
    "Cardio history, persistence, combined workouts, pace, units, filters and responsive layouts passed",
  );
}
