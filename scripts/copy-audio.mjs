// Copies the parent's recordings from audio/ into public/audio so Next serves them.
// audio/ is the source of truth and is never modified here.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dest = join(root, "public", "audio");
rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync(join(root, "audio"), dest, { recursive: true });
console.log("audio copied to public/audio");
