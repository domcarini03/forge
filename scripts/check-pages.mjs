// Fail closed if public/ copies an unexpected file into the Pages artifact.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, lstatSync } from "node:fs";
import { createHash } from "node:crypto";

const base = "/forge/";
const icons = new Map([
  [
    "forge-180.png",
    "ea378af8e3569ad49ffbf46fac653332bd8dbe979c7cf714e5d13db1d7de5323",
  ],
  [
    "forge-192.png",
    "11e42817e939e4628d55b84dbe43d5a6542f39375ef80c9cb76925898a45d079",
  ],
  [
    "forge-512.png",
    "39223ed128ef05cccec675e56d54d58df8b1f2f2b64324d2c85816e94e5ee3e0",
  ],
]);
const allowed = new Set([
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  ...icons.keys(),
]);
const files = new Set();
for (const raw of readdirSync("dist", { recursive: true })) {
  const path = raw.replaceAll("\\", "/");
  const stat = lstatSync("dist/" + path);
  if (stat.isDirectory() && path === "assets") continue;
  assert(
    stat.isFile() && stat.nlink === 1,
    "Unexpected directory or link in dist",
  );
  assert(
    allowed.has(path) ||
      /^assets\/(?:index-[\w-]+\.(?:css|js)|(?:inter|barlow-condensed)-[\w-]+\.woff2)$/.test(
        path,
      ),
    "Unapproved Pages file: " + path,
  );
  files.add(path);
}
for (const path of allowed) assert(files.has(path), "Missing " + path);
for (const [path, digest] of icons)
  assert.equal(
    createHash("sha256")
      .update(readFileSync("dist/" + path))
      .digest("hex"),
    digest,
    "Review changed icon " + path,
  );
const read = (path) => readFileSync("dist/" + path, "utf8");
const origin = "https://example.invalid";
const url = new URL(base, origin);
function checkPath(ref, from = url) {
  const target = new URL(ref, from);
  assert(
    target.origin === origin &&
      target.pathname.startsWith(base) &&
      files.has(target.pathname.slice(base.length)),
    "Broken Pages path: " + ref,
  );
}
const html = read("index.html");
assert(
  html.includes('src="/forge/assets/') && html.includes('href="/forge/assets/'),
  "Build with the /forge/ Vite base",
);
for (const [, ref] of html.matchAll(/(?:src|href)="([^"]+)"/g)) checkPath(ref);
const manifest = JSON.parse(read("manifest.webmanifest"));
for (const field of ["start_url", "scope"])
  assert.equal(new URL(manifest[field], url).href, url.href);
assert.equal(manifest.display, "standalone");
for (const icon of manifest.icons) checkPath(icon.src);
for (const path of files) {
  if (path.endsWith(".css"))
    for (const [, ref] of read(path).matchAll(/url\(["']?([^)"']+)["']?\)/g))
      checkPath(ref, new URL(path, url));
  if (/\.(js|html|css|webmanifest)$/.test(path))
    assert(
      !/-----BEGIN [\w ]*PRIVATE KEY|github_pat_|gh[pousr]_[\w]{28,}|(?:AKIA|ASIA)[A-Z0-9]{16}|data:image\/[^;]+;base64,[a-z0-9+/]{100}|"localDate"\s*:\s*"\d{4}-\d\d-\d\d"/i.test(
        read(path),
      ),
      "Review possible private content in " + path,
    );
}
const paths = JSON.parse(
  read("sw.js").match(/^const assets=(\[.*?\]), version=/)[1],
);
assert.deepEqual(
  new Set(paths),
  new Set([...files].filter((p) => p !== "sw.js").map((p) => "./" + p)),
);
console.log(
  "Pages artifact verified at /forge/ with " + files.size + " approved files.",
);
