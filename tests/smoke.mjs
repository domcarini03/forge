import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  configFile: false,
  preview: { host: "127.0.0.1", port: 0 },
});
let browser;
try {
  browser = await chromium.launch({ channel: "msedge" });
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
  await page.locator("input").fill("12");
  await click("Save cardio");
  await see("Treadmill");
  await click("Progress");
  await see("Personal records");
  await click("Settings");
  await see("Workout defaults");
  await click("Home");
  await see("12 min logged in total");
  console.log(
    "Layout, navigation, offline reload, draft recovery and cardio passed",
  );
} finally {
  await browser?.close();
  await server.close();
}
