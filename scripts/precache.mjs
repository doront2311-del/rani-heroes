// After `next build`, lists every file in out/ so the service worker can cache
// the whole app (code, audio, icons) on first load. The version changes whenever
// any file changes, which makes the tablet pick up a new release.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");
const skip = new Set(["sw.js", "precache.json"]);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const hash = createHash("sha256");
const files = [];
for (const p of walk(out).sort()) {
  const rel = relative(out, p).split(sep).join("/");
  if (skip.has(rel) || rel.endsWith(".txt") || rel.endsWith(".map")) continue;
  hash.update(rel);
  hash.update(readFileSync(p));
  files.push("/" + rel.replace(/index\.html$/, "").replace(/\.html$/, ""));
}
const version = hash.digest("hex").slice(0, 12);
writeFileSync(join(out, "precache.json"), JSON.stringify({ version, files }));
console.log(`precache: ${files.length} files, version ${version}`);
