import fs from "node:fs";
import path from "node:path";
import ReadVersion from "@forgejo-ask/extension/build/ReadVersion";
import BuildInstructions from "./src/sign/BuildInstructions";
import SourceArchive from "./src/sign/SourceArchive";

// Writes the source code that Mozilla wants with the extension to artifacts/. An upload by hand on
// addons.mozilla.org asks for it, and sign.ts sends it along.
const workspace = import.meta.dirname;
const root = path.join(workspace, "../../../..");
const instructions = new BuildInstructions();
const sourceArchive = new SourceArchive(root, instructions);
sourceArchive.requireCommitted();
const readVersion = new ReadVersion();
const { version } = readVersion.run("firefox-extension");
const artifactsFolder = path.join(workspace, "artifacts");
fs.mkdirSync(artifactsFolder, { recursive: true });
const sourceFile = path.join(artifactsFolder, `forgejo-ask-firefox-${version}-source.zip`);
sourceArchive.run(sourceFile, version);

console.log(`Wrote ${sourceFile}`);
