import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

// Bundles the userscript into one file for Violentmonkey/Tampermonkey.
// It runs on no site by default: the user adds their Forgejo's pages as user matches in the userscript
// manager, or builds them in with FORGEJO_ASK_MATCH (comma-separated).

// The version of this checkout (infrastructure/scripts/versioning/Readme.md): `x.y.z` on a release,
// `x.y.z.N` past it, plus `+dirty` with uncommitted changes. The script is run, not imported: the
// versioning code lives outside the workspaces. `@version` gets the part before `+`, since the
// userscript managers compare it to offer updates; the full label goes into the build message.
const runVersion = join(import.meta.dirname, "../../../infrastructure/scripts/versioning/src/runVersion.ts");
const versionOutput = execFileSync(process.execPath, ["--import", "tsx", runVersion, "userscript", "--label"], { encoding: "utf8" });
const label = versionOutput.trim();
const [version] = label.split("+");

// A file view (`/src/…`) also matches folder pages; the userscript does nothing on a page without a file.
// The default host can't exist (`.invalid` is reserved, RFC 2606). The lines must not be left out or
// blank instead: userscript managers run a script without any @match on every page.
const defaultMatches = [
  "https://forgejo.invalid/*/*/pulls/*/files*",
  "https://forgejo.invalid/*/*/pulls/*/commits/*",
  "https://forgejo.invalid/*/*/commit/*",
  "https://forgejo.invalid/*/*/src/*",
];
const givenMatches = (process.env.FORGEJO_ASK_MATCH ?? "").split(",").map((match) => match.trim()).filter((match) => match !== "");
const matches = givenMatches.length === 0 ? defaultMatches : givenMatches;
const matchLines = matches.map((match) => `// @match        ${match}`);

// Shown in the userscript manager's editor, since its field for user matches gives no example. It
// follows the header block, so no manager reads it as part of the header.
const matchHelp = [
  "",
  "// This build runs on no site yet. To run it on your Forgejo, add these lines as user matches in this",
  "// script's settings in the userscript manager, with your Forgejo's address instead of",
  "// https://forgejo.invalid. Keep the rest of each line as it is:",
  ...defaultMatches.map((match) => `//   ${match}`),
];
const helpLines = givenMatches.length === 0 ? matchHelp : [];

// Userscript managers identify a script by @namespace and @name: changing either makes every existing
// install a second script with empty settings.
const repositoryUrl = "https://github.com/mandano/forgejo-ask";

// No @updateURL or @downloadURL: the userscript isn't released as a file, everyone builds their own.
const banner = [
  "// ==UserScript==",
  "// @name         Forgejo Ask",
  `// @namespace    ${repositoryUrl}`,
  `// @version      ${version}`,
  "// @description  Ask an agent about a line, file, PR or commit in a Forgejo diff, or about a line or file in a file view. Private: nothing is posted to Forgejo.",
  "// @author       mandano",
  "// @license      GPL-3.0-or-later",
  `// @homepageURL  ${repositoryUrl}`,
  `// @supportURL   ${repositoryUrl}/issues`,
  ...matchLines,
  "// @grant        GM_xmlhttpRequest",
  "// @grant        GM_getValue",
  "// @grant        GM_setValue",
  "// @grant        GM_deleteValue",
  "// @grant        GM_registerMenuCommand",
  "// @connect      127.0.0.1",
  "// @connect      localhost",
  "// @run-at       document-idle",
  "// ==/UserScript==",
  ...helpLines,
  "",
].join("\n");

// Paths are relative to this file, so the build works from the workspace and from the root.
// FORGEJO_ASK_OUTFILE (an absolute path) writes the bundle elsewhere, as the browser tests do for
// their own @match, so they don't overwrite the build in dist/.
const entryPoint = join(import.meta.dirname, "src/main.ts");
const outfile = process.env.FORGEJO_ASK_OUTFILE ?? join(import.meta.dirname, "dist/forgejo-ask.user.js");

// The bundle names each source file in a comment, relative to `absWorkingDir`. Fixed here, so the
// same checkout gives the same bytes from any folder and a release can be rebuilt and compared.
await build({
  absWorkingDir: import.meta.dirname,
  entryPoints: [entryPoint],
  outfile,
  bundle: true,
  format: "iife",
  target: "es2022",
  charset: "utf8",
  legalComments: "none",
  banner: { js: banner },
});

console.log(`Built ${outfile}, version ${label}`);
