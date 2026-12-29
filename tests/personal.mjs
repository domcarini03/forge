import assert from "node:assert/strict";
export async function personal(browser, url) {
  const p = await browser.newPage({ viewport: { width: 320, height: 750 } });
  p.setDefaultTimeout(6000);
  p.on("dialog", (d) => d.accept());
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const external = [];
  p.on("request", (r) => {
    if (
      (r.url().startsWith("http") && !r.url().startsWith(url)) ||
      r.method() === "POST"
    )
      external.push(r.url());
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const see = (text) => p.getByText(text, { exact: true }).first().waitFor();
  const dialog = p.getByRole("dialog");
  const field = (name) => dialog.locator('[name="' + name + '"]');
  const fit = async () => {
    for (const width of [320, 390, 1280, 390]) {
      await p.setViewportSize({ width, height: 810 });
      assert(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll("dialog[open],.progressNav")].every(
              (d) => d.scrollWidth <= d.clientWidth + 1,
            ),
        ),
        "personal layout " + width,
      );
    }
  };
  await p.goto(url);
  await p.getByText("Daily check-in", { exact: true }).click();
  await click("Check in today");
  await field("energy").selectOption("4");
  await field("sleepQuality").selectOption("3");
  await field("motivation").selectOption("5");
  await field("readiness").selectOption("2");
  await dialog.locator("summary").click();
  await field("muscle").first().check();
  await field("notes").fill("Rest day");
  await fit();
  await click("Save check-in");
  await see("Rest day");
  await see("4 / 5");
  await click("Add past check-in");
  await field("energy").selectOption("1");
  await click("Save check-in");
  await dialog.getByRole("alert").waitFor();
  await field("date").fill("2025-01-01");
  await click("Save check-in");
  await p.locator(".plot button").nth(1).waitFor();
  await p.locator(".plot button").first().click();
  await see("1 / 5");
  await click("Add past check-in");
  await field("date").fill("2025-01-02");
  await field("energy").selectOption("4");
  await click("Save check-in");
  await see("2.5 / 5");
  await click("Edit today");
  await field("soreness").selectOption("2");
  await click("Save check-in");
  await dialog.waitFor({ state: "hidden" });
  await p.getByLabel("Recovery trend").selectOption("soreness");
  await see("2 / 5");
  await fit();
  await click("Body");
  await click("Log measurement");
  await field("value").fill("100");
  await field("unit").selectOption("lb");
  await click("Save measurement");
  await p.getByLabel("Chart unit").selectOption("kg");
  await see("45.36 kg");
  await click("Log measurement");
  await p.getByLabel("Measurement type").selectOption("Waist");
  await field("unit").selectOption("in");
  await field("value").fill("30");
  await fit();
  await click("Save measurement");
  await p.getByLabel("Chart unit").selectOption("cm");
  await see("76.2 cm");
  await p.locator(".entry").first().click();
  await field("value").fill("32");
  await click("Save measurement");
  await see("32 in");
  await click("Log measurement");
  await p.getByLabel("Measurement type").selectOption("Custom");
  await field("custom").fill("Neck");
  await field("value").fill("40");
  await field("unit").selectOption("cm");
  await click("Save measurement");
  await see("40 cm");
  const png = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 2400;
    c.height = 600;
    const g = c.getContext("2d");
    g.fillStyle = "green";
    g.fillRect(0, 0, 2000, 600);
    return c.toDataURL().split(",")[1];
  });
  const file = {
    name: "fixture.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  };
  await click("Add photo");
  await field("date").fill("2025-01-01");
  await field("file").setInputFiles(file);
  await p.evaluate(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name === "photos") {
        IDBObjectStore.prototype.add = add;
        throw new DOMException("Full", "QuotaExceededError");
      }
      return add.apply(this, args);
    };
  });
  await click("Save photo");
  await dialog.getByRole("alert").waitFor();
  await click("Save photo");
  await p.getByRole("button", { name: /View Front/ }).waitFor();
  await click("Add photo");
  await field("camera").setInputFiles(file);
  await field("view").selectOption("Side");
  await click("Save photo");
  await p.getByRole("button", { name: /View Side/ }).waitFor();
  await p.reload();
  await click("Progress");
  await click("Body");
  await see("40 cm");
  await p.getByRole("button", { name: "Compare", exact: true }).first().click();
  await click("Compare");
  await see("Comparison");
  await p.waitForFunction(
    () =>
      document.querySelectorAll(".comparison img").length === 2 &&
      [...document.querySelectorAll(".comparison img")].every(
        (i) => i.naturalWidth === 1920,
      ),
  );
  await fit();
  await p.getByRole("button", { name: /View Front/ }).click();
  const download = p.waitForEvent("download");
  await dialog.getByText("Export photo").click();
  assert.match((await download).suggestedFilename(), /\.jpg$/);
  await field("view").selectOption("Custom");
  await field("label").fill("Alternate");
  await click("Save photo");
  await p.getByRole("button", { name: /View Alternate/ }).click();
  await click("Delete photo");
  await p.locator(".comparison").waitFor({ state: "detached" });
  await p.locator(".entry").first().click();
  await click("Delete measurement");
  await see("32 in");
  await click("Recovery");
  await see("Rest day");
  await click("Edit today");
  await click("Delete check-in");
  await see("Check in today");
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  await p.close();
  console.log(
    "Body units, check-ins, private photo compression, export, comparison, quota retry, persistence and responsive layouts passed",
  );
}
