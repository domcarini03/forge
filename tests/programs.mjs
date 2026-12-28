import assert from "node:assert/strict";
export async function programs(page, click, see, choose, fit) {
  const select = async (name) =>
    page.getByLabel("Training program").selectOption({ label: name });
  const days = async (names) => {
    await page
      .locator(".split button")
      .first()
      .getByText(names[0], { exact: true })
      .waitFor();
    assert.deepEqual(
      await page.locator(".split button").allTextContents(),
      names,
    );
  };
  const muscle = ["Chest/Triceps", "Back/Biceps", "Legs", "Shoulders/Abs"];
  const arnold = ["Chest/Back", "Shoulders/Arms", "Legs"];
  await select("Muscle Group Split");
  await days(muscle);
  await click("Edit Chest/Triceps");
  const name = page.getByLabel("Routine name");
  await name.fill("Delts/Arms");
  await click("Shoulders");
  assert.equal(await name.inputValue(), "Delts/Arms");
  await click("Save routine");
  await click("New routine");
  await click("Quads");
  await click("Calves");
  assert.equal(await name.inputValue(), "Quads/Calves");
  await click("Chest");
  await name.fill("Custom day");
  await click("Add exercise");
  await choose("plank", /^Plank Core/);
  await click("Save routine");
  await click("Edit Custom day");
  assert.equal(await page.locator(".muscles [aria-pressed=true]").count(), 3);
  await click("Close editor");
  await click("Custom day");
  await click("Home");
  await page.locator(".hero h2").getByText("Custom day").waitFor();
  await fit();
  await page.reload();
  await page.locator(".hero h2").getByText("Custom day").waitFor();
  await click("Start Workout");
  await page.getByLabel("Seconds", { exact: true }).first().fill("30");
  await click("Complete set 1");
  await click("Finish");
  await see("Set 1 · 30 sec");
  await click("Workout");
  await click("Edit Custom day");
  await name.fill("Day renamed");
  await click("Save routine");
  await click("Edit Day renamed");
  await click("Close editor");
  await select("Arnold Split");
  await days(arnold);
  await click("Edit Shoulders/Arms");
  await name.fill("Shoulder day");
  await click("Save routine");
  await click("Shoulder day");
  await click("Home");
  await page.locator(".hero h2").getByText("Shoulder day").waitFor();
  await page.locator("nav").getByText("History").click();
  await page.locator(".calendar [aria-current=date]").click();
  await page.getByRole("button", { name: /Custom day .*Strength/ }).click();
  await see("Set 1 · 30 sec");
  await click("Progress");
  await see("Core");
  assert.equal(await page.getByText("Quads", { exact: true }).count(), 0);
  await click("Workout");
  await select("Muscle Group Split");
  await days(["Delts/Arms", ...muscle.slice(1), "Day renamed"]);
  await select("Original Split");
  await see("Saved workout");
  await click("Edit Push");
  await name.fill("Monday power");
  await click("Save routine");
  await click("Start Monday power");
  await see("Target · 30–60 seconds");
  await click("Discard draft");
  console.log(
    "Program isolation, preset edits, suggestions, overlapping muscles, historical names and exercise attribution passed",
  );
}
