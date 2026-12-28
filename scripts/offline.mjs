import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map(
    (f) =>
      f.parentPath.replaceAll("\\", "/").replace(/^dist\/?/, "") + "/" + f.name,
  )
  .map((f) => "./" + f.replace(/^\//, ""));
const hash = createHash("sha256");
for (const file of files)
  hash.update(file).update(readFileSync("dist/" + file));
writeFileSync(
  "dist/sw.js",
  "const assets=" +
    JSON.stringify(files) +
    ', version="' +
    hash.digest("hex") +
    '"\n' +
    readFileSync("scripts/worker.js", "utf8"),
);
