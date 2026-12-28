import assert from "node:assert/strict";
export async function phase3(page, click, see, choose, fit) {
  await click("Workout");
  await click("New routine");
  await page.getByLabel("Routine name").fill("A day");
  await click("Add exercise");
  await choose("bench press barbell", /^Bench Press Chest · Barbell/);
  await page.getByLabel("Sets", { exact: true }).fill("1");
  await click("Add exercise");
  await choose("pushup", /^Push-up/);
  await page.getByLabel("Sets", { exact: true }).last().fill("1");
  await page.getByLabel("Rest (s)", { exact: true }).last().fill("90");
  await click("Save routine");
  await see("2 exercises");
  await page.reload();
  await click("Workout");
  await click("Duplicate A day");
  await click("Save routine");
  await click("Move A day copy up");
  await click("Delete A day copy");
  await click("Start A day");
  await see("Target · 8–12 reps");
  await click("Options for Bench Press");
  await page.getByLabel("Superset", { exact: true }).selectOption({ index: 1 });
  await page.getByLabel("Set type").first().selectOption("drop");
  await click("+ Add drop segment");
  const row = (i) => page.locator(".set").nth(i);
  for (const [i, load, reps] of [
    [0, 100, 5],
    [1, 80, 6],
    [2, 50, 8],
    [3, 0, 12],
  ]) {
    if (load)
      await row(i).getByLabel("Weight", { exact: true }).fill(String(load));
    await row(i).getByLabel("Reps", { exact: true }).fill(String(reps));
    await row(i).locator(".check").click();
    if (i < 3) assert.equal(await page.getByRole("timer").count(), 0);
  }
  await see("2 completed · 1,380 lb volume");
  const timer = page.getByRole("timer");
  await timer.waitFor();
  const seconds = async () => {
    const [m, s] = (await timer.innerText()).split(":").map(Number);
    return m * 60 + s;
  };
  assert((await seconds()) <= 90 && (await seconds()) > 85);
  await click("Pause rest");
  const initial = await seconds();
  await click("Plus 15 seconds");
  assert.equal(await seconds(), initial + 15);
  await click("Minus 15 seconds");
  await see("Saved draft");
  await page.reload();
  await click("Resume Workout");
  assert.equal(await seconds(), initial);
  await click("Resume rest");
  await see("Saved draft");
  await page.waitForTimeout(1200);
  await page.reload();
  await click("Resume Workout");
  assert((await seconds()) < initial);
  await click("Restart rest");
  assert((await seconds()) >= 89);
  await fit();
  await click("Skip rest");
  await click("Finish");
  await see("Round 1 · Segment 3 · 50 lb × 8 reps · drop");
  await click("Save as routine");
  await page.getByLabel("Routine name").fill("Saved workout");
  await click("Save routine");
  await see("Routine saved");
  await click("History");
  await click("Previous month");
  await click("Next month");
  await page.locator(".calendar [aria-current=date]").click();
  await page.getByRole("button", { name: /A day .*Strength/ }).click();
  await see("Round 1 · Segment 2 · 80 lb × 6 reps · drop");
  await click("Workout");
  await click("Start A day");
  await see("Copy targets");
  assert.equal(await page.locator(".set").count(), 2);
  await page.getByText("Copy targets").first().click();
  assert.equal(await page.locator(".set").count(), 4);
  await see("0 completed · 0 lb volume");
  await click("Discard draft");
  await click("Settings");
  await page.getByLabel("Strength (s)").fill("135");
  await page.getByText("Use preset").first().click();
  await page.getByLabel("Start after completing a set").uncheck();
  await click("Save timer settings");
  await see("Timer settings saved");
  await page.reload();
  await click("Workout");
  await click("Start Saved workout");
  await see("Start rest · 135s");
  await row(1).getByLabel("Reps", { exact: true }).fill("8");
  await row(1).locator(".check").click();
  await row(0).getByLabel("Weight", { exact: true }).fill("20");
  await row(0).getByLabel("Reps", { exact: true }).fill("5");
  await row(0).locator(".check").click();
  await see("2 completed · 100 lb volume");
  assert.equal(await page.getByRole("timer").count(), 0);
  await click("Start rest · 135s");
  assert((await seconds()) >= 134);
  await click("Discard draft");
  await click("Edit Push");
  await click("Add exercise");
  await choose("plank", /^Plank Core/);
  await click("Save routine");
  await click("Start Push");
  await see("Target · 30–60 seconds");
  assert.equal(await page.locator(".set").count(), 3);
  await click("Discard draft");
  console.log(
    "Preset changes, disabled auto-start, manual timer, and split customization passed",
  );
  console.log(
    "Routine persistence, grouping, drops, optional RPE, rest recovery, month navigation and copying passed",
  );
}
