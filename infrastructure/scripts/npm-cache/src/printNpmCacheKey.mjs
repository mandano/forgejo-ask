// Entry point: prints the key the workflows cache ~/.npm under (see NpmCacheKey.ts).
// Plain JavaScript, so node runs it before `npm ci` without tsx; node strips the types of the
// imported .ts file itself.
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import NpmCacheKey from "./NpmCacheKey.ts";

const rootDir = path.join(import.meta.dirname, "..", "..", "..", "..");
const lockfilePath = path.join(rootDir, "package-lock.json");
const lockfileText = fs.readFileSync(lockfilePath, "utf8");
const npmCacheKey = new NpmCacheKey("npm-deps-");
const key = npmCacheKey.run(lockfileText);
process.stdout.write(`${key}\n`);
