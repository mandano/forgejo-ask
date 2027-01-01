import path from "node:path";
import BuildExtension from "@forgejo-ask/extension/build/BuildExtension";
import ManifestBase from "@forgejo-ask/extension/build/ManifestBase";
import ReadVersion from "@forgejo-ask/extension/build/ReadVersion";
import FirefoxManifest from "./src/FirefoxManifest";

// Builds the extension for Firefox into dist/, or into FORGEJO_ASK_OUTDIR (an absolute path), as the
// test does. The folder is emptied first.
// FORGEJO_ASK_EXTENSION_VERSION sets the version where there is no git history: in the source archive for Mozilla.
const readVersion = new ReadVersion(process.env.FORGEJO_ASK_EXTENSION_VERSION);
const version = readVersion.run("firefox-extension");
const base = new ManifestBase();
const firefoxManifest = new FirefoxManifest(base);
const manifest = firefoxManifest.run(version);
const outputFolder = process.env.FORGEJO_ASK_OUTDIR ?? path.join(import.meta.dirname, "dist");
const buildExtension = new BuildExtension(outputFolder);
await buildExtension.run(manifest);

console.log(`Built ${outputFolder}, version ${version.label}`);
