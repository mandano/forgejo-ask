import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import ReadVersion from "@forgejo-ask/extension/build/ReadVersion";
import ListingMetadata from "./src/listing/ListingMetadata";
import ReleaseVersion from "./src/listing/ReleaseVersion";
import StoreListing from "./src/listing/StoreListing";
import SigningKeys from "./src/sign/SigningKeys";

// Packages the extension and submits it to addons.mozilla.org as a version of the listed add-on,
// with its source code and the texts of store-listing.md. Mozilla reviews it; this doesn't wait for
// that. Run it in a clone of the published repository, at the release's tag.
const workspace = import.meta.dirname;
const root = path.join(workspace, "../../../..");
const envFile = path.join(root, ".env");
const envText = fs.existsSync(envFile) ? fs.readFileSync(envFile, "utf8") : "";
const signingKeys = new SigningKeys(process.env, envText);
const keys = signingKeys.run();
const readVersion = new ReadVersion();
const versionLabel = readVersion.run("firefox-extension");
const releaseVersion = new ReleaseVersion();
if (!releaseVersion.isRelease(versionLabel)) {
  throw new Error(`${versionLabel.label} is no release: check out the tag of a release, with nothing changed`);
}

const { version } = versionLabel;
// The source code first, since it refuses uncommitted changes.
execFileSync("npm", ["run", "source"], { cwd: workspace, stdio: "inherit" });
execFileSync("npm", ["run", "package"], { cwd: workspace, stdio: "inherit" });

const listingText = fs.readFileSync(path.join(workspace, "store-listing.md"), "utf8");
const storeListing = new StoreListing(listingText);
const listingMetadata = new ListingMetadata(storeListing);
const metadata = listingMetadata.run(version);
const metadataFile = path.join(workspace, "artifacts/amo-metadata.json");
fs.writeFileSync(metadataFile, JSON.stringify(metadata, undefined, 2));

const sourceFile = path.join(workspace, `artifacts/forgejo-ask-firefox-${version}-source.zip`);
const submitArgs = [
  "sign",
  "--source-dir",
  "dist",
  "--artifacts-dir",
  "artifacts",
  "--channel",
  "listed",
  "--amo-metadata",
  metadataFile,
  "--upload-source-code",
  sourceFile,
  "--approval-timeout",
  "0",
];
execFileSync("web-ext", submitArgs, { cwd: workspace, stdio: "inherit", env: { ...process.env, ...keys } });
