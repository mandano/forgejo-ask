import path from "node:path";
import BuildExtension from "@forgejo-ask/extension/build/BuildExtension";
import ManifestBase from "@forgejo-ask/extension/build/ManifestBase";
import ReadVersion from "@forgejo-ask/extension/build/ReadVersion";
import ChromeManifest from "./src/ChromeManifest";

// Builds the extension for Chrome into dist/, or into FORGEJO_ASK_OUTDIR (an absolute path), as the
// test does. The folder is emptied first.
const readVersion = new ReadVersion();
const version = readVersion.run("chrome-extension");
const base = new ManifestBase();
const chromeManifest = new ChromeManifest(base);
const manifest = chromeManifest.run(version);
const outputFolder = process.env.FORGEJO_ASK_OUTDIR ?? path.join(import.meta.dirname, "dist");
const buildExtension = new BuildExtension(outputFolder);
await buildExtension.run(manifest);

console.log(`Built ${outputFolder}, version ${version.label}`);
