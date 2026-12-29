import { chromium } from "playwright";
import { createServer } from "node:http";
import { mkdtemp, readFile, readdir, rm, realpath } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, basename } from "node:path";
import assert from "node:assert/strict";

// Serve only the built files. Two worker versions simulate consecutive deployments.
export async function readiness() {
  const base = "/forge/";
  const types = {
    js: "text/javascript",
    css: "text/css",
    html: "text/html",
    webmanifest: "application/manifest+json",
    png: "image/png",
    woff2: "font/woff2",
  };
  const files = new Map();
  for (const f of await readdir("dist", {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!f.isFile()) continue;
    const path = join(f.parentPath, f.name);
    files.set(base + path.slice(5).replaceAll("\\", "/"), await readFile(path));
  }
  let next = false;
  const missing = [];
  const server = createServer((req, res) => {
    const path = req.url === base ? base + "index.html" : req.url;
    const file = files.get(path);
    if (!file || req.method !== "GET") {
      missing.push(req.method + " " + path);
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[path.split(".").at(-1)],
      "Cache-Control": "no-store",
    });
    res.end(
      path === base + "sw.js" && !next
        ? file.toString().replace('version="', 'version="previous-')
        : file,
    );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port + base;
  const temp = await realpath(tmpdir());
  const profile = await mkdtemp(join(temp, "forge-qa-"));
  const errors = [];
  let context, p;
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const see = (t) => p.getByText(t, { exact: true }).first().waitFor();
  async function launch(offline = false) {
    context = await chromium.launchPersistentContext(profile, {
      channel: "msedge",
      headless: true,
      offline,
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
      timezoneId: "America/Chicago",
    });
    context.setDefaultTimeout(8000);
    context.on("request", (req) => {
      if (
        /^https?:/.test(req.url()) &&
        (!req.url().startsWith(url) || req.method() !== "GET")
      )
        errors.push(req.method() + " " + req.url());
    });
    p = context.pages()[0];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.goto(url);
    await see("FORGE");
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  }
  async function fit(stage) {
    const issues = await p.evaluate(() => {
      const issues = [];
      if (document.documentElement.scrollWidth > innerWidth)
        issues.push("document");
      for (const el of document.querySelectorAll(
        "dialog[open],button, .fields label, .progressNav, .tools, .split, .rest, .sessionBar",
      )) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || el.closest(".plot")) continue;
        if (
          r.left < -1 ||
          r.right > innerWidth + 1 ||
          el.scrollWidth > el.clientWidth + 2
        )
          issues.push([
            el.className,
            el.textContent.slice(0, 40),
            r.left,
            r.right,
            el.scrollWidth,
            el.clientWidth,
          ]);
      }
      for (const input of document.querySelectorAll("input[type=number]")) {
        if (
          input.getBoundingClientRect().width &&
          (parseFloat(getComputedStyle(input).fontSize) < 16 ||
            !input.inputMode)
        )
          issues.push(input.outerHTML);
      }
      return issues;
    });
    assert.deepEqual(
      issues,
      [],
      stage + " " + p.viewportSize().width + " " + JSON.stringify(issues),
    );
  }
  try {
    await launch();
    const manifest = await p.evaluate(async () => {
      const link = document.querySelector("link[rel=manifest]").href;
      const m = await (await fetch(link)).json();
      const logo = document.querySelector(".brand img");
      await logo.decode();
      if (
        logo.naturalWidth !== 180 ||
        logo.src !== new URL("forge-180.png", link).href
      )
        throw Error("Wrong logo path");
      if (
        document.querySelector("link[rel=icon]").href !==
          new URL("forge-192.png", link).href ||
        document.querySelector("link[rel=apple-touch-icon]").href !== logo.src
      )
        throw Error("Wrong head icon path");
      if (
        (await navigator.serviceWorker.ready).active.scriptURL !==
        new URL("sw.js", link).href
      )
        throw Error("Wrong worker path");
      for (const icon of [
        ...m.icons,
        { src: "forge-180.png", sizes: "180x180" },
      ]) {
        const img = new Image();
        img.src = new URL(icon.src, link);
        await img.decode();
        if (img.naturalWidth + "x" + img.naturalHeight !== icon.sizes)
          throw Error("Wrong icon dimensions");
      }
      return [
        new URL(m.scope, link).href,
        new URL(m.start_url, link).href,
        m.display,
        (await navigator.serviceWorker.ready).scope,
      ];
    });
    assert.deepEqual(manifest, [url, url, "standalone", url]);
    await fit("Home");
    await click("Settings");
    await p.getByLabel("Weekly strength goal").selectOption("4");
    await see("4 workouts per week · lb · mi");
    await click("Workout");
    await click("Start empty workout");
    await click("Add exercise");
    await p.getByLabel("Search exercises").fill("bench press dumbbell");
    await p
      .getByRole("button", { name: /^Bench Press Chest/ })
      .first()
      .click();
    await p.locator("summary").click();
    await p.getByLabel("Session RPE").selectOption("7.5");
    await p.getByLabel("Workout date").fill("2024-02-29");
    await p
      .getByLabel("Workout name")
      .fill("Back and shoulders with a long name");
    await p.getByLabel("Weight", { exact: true }).fill("25.5");
    await p.getByLabel("Reps", { exact: true }).fill("8");
    await click("Complete set 1");
    await see("1 completed · 408 lb volume");
    await see("Saved draft");
    await fit("Workout");
    await click("Add cardio");
    await p.locator("dialog [name=minutes]").fill("5");
    await p.setViewportSize({ width: 402, height: 382 });
    await p.locator("dialog textarea").focus();
    await fit("Keyboard height");
    await click("Save cardio");
    await see("Saved draft");
    await context.close();
    await launch(true);
    await click("Resume Workout");
    await see("1 completed · 408 lb volume");
    assert.equal(await p.getByLabel("RPE", { exact: true }).inputValue(), "");
    await click("Finish");
    await see("Session RPE 7.5/10");
    await see("Treadmill");
    await context.setOffline(false);
    next = true;
    await p.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
    await p.waitForFunction(
      async () => !!(await navigator.serviceWorker.ready).waiting,
    );
    assert.equal(
      await p.evaluate(
        async () =>
          (await caches.keys()).filter((k) => k.startsWith("forge:")).length,
      ),
      2,
    );
    await context.close();
    await launch();
    await p.waitForFunction(
      async () =>
        (await caches.keys()).filter((k) => k.startsWith("forge:")).length ===
          1 && !(await caches.keys()).some((k) => k.includes("previous-")),
    );
    const assets = await p.evaluate(async () => {
      const c = await caches.open((await caches.keys())[0]);
      return (await c.keys()).map((r) => new URL(r.url).pathname).sort();
    });
    assert.deepEqual(
      assets,
      [...files.keys()].filter((k) => !k.endsWith("sw.js")).sort(),
    );
    await see("Back and shoulders with a long name");
    await click("Settings");
    await see("4 workouts per week · lb · mi");
    await p.locator("nav").getByText("History").click();
    await click("All dates");
    await p.getByLabel("Search sessions or exercises").fill("2024-02-29");
    await p
      .getByRole("button", { name: /Back and shoulders.*Strength/ })
      .click();
    await see("Session RPE 7.5/10");
    assert.match(await p.locator(".stats").innerText(), /408 lb/);
    await click("Progress");
    await click("All");
    await p.getByLabel("Strength metric").selectOption("Workouts");
    await click("Earlier");
    await click("Later");
    await click("Monthly workouts");
    await p.locator(".plot button").first().click();
    await see("1 workout");
    await click("Settings");
    await click("Exercise library");
    await click("Create custom");
    await p.getByLabel("Exercise name").fill("Test archive");
    await click("Save exercise");
    await click("Edit Test archive");
    p.once("dialog", (d) => d.accept());
    await click("Archive exercise");
    await click("Show archived exercises");
    await click("Edit Test archive");
    await click("Restore exercise");
    await click("Edit Test archive");
    await click("Close library");
    for (const width of [320, 360, 375, 390, 402, 430]) {
      await p.setViewportSize({ width, height: width === 402 ? 874 : 740 });
      for (const tab of [
        "Home",
        "Workout",
        "History",
        "Progress",
        "Settings",
      ]) {
        await p.locator("nav").getByText(tab, { exact: true }).click();
        await fit(tab);
        if (tab === "Progress")
          for (const key of ["Strength", "Cardio", "Body", "Recovery"]) {
            await click(key);
            await fit(key);
          }
      }
    }
    assert.deepEqual(missing, []);
    assert.deepEqual(errors, []);
    console.log(
      "Nested hosting, local requests, manifest, icons, cache, offline browser restart, waiting update, goal, RPE, dates and mobile layouts passed",
    );
  } finally {
    await context?.close();
    server.close();
    const path = await realpath(profile);
    assert(
      dirname(path) === temp &&
        basename(path).startsWith("forge-qa-") &&
        path === profile,
    );
    await rm(path, { recursive: true, force: true, maxRetries: 4 });
  }
}
