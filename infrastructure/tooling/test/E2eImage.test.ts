import assert from "node:assert";
import { describe, it } from "node:test";
import FindE2eImageTags from "./FindE2eImageTags";
import ReadContainerfileArg from "./ReadContainerfileArg";
import ReadContainerfileLabel from "./ReadContainerfileLabel";
import ReadManifestString from "./ReadManifestString";
import ReadRepositoryFile from "./ReadRepositoryFile";

// The browser tests run in their own job image. Its tag is a number
// raised with every change to its Containerfile, so every place that names the image must agree
// with the Containerfile's label. The browsers in the image must be the ones the installed
// @playwright/test expects, or a bump of the package fails with "Executable doesn't exist".
describe("E2e image", function () {
  const files = new ReadRepositoryFile();
  const findTags = new FindE2eImageTags();
  const readArg = new ReadContainerfileArg();
  const readLabel = new ReadContainerfileLabel();
  const readManifest = new ReadManifestString();
  const containerfile = files.run("infrastructure/containerfiles/e2e/Containerfile");
  const manifestText = files.run("package.json");
  const manifest: unknown = JSON.parse(manifestText);

  it("the Containerfile has a version label", function () {
    const version = readLabel.run(containerfile, "version");

    assert.match(String(version), /^\d+$/);
  });

  it("the npm scripts name the image with the Containerfile's version", function () {
    const version = readLabel.run(containerfile, "version");
    const scripts = ["in-e2e-container", "build:e2e-image"];
    const found: Record<string, string[]> = {};
    const expected: Record<string, string[]> = {};
    for (const name of scripts) {
      const script = readManifest.run(manifest, ["scripts", name]);
      found[name] = findTags.run(String(script));
      expected[name] = [String(version)];
    }

    assert.deepStrictEqual(found, expected);
  });

  it("the image's Playwright is the version in package-lock.json", function () {
    const lockText = files.run("package-lock.json");
    const lock: unknown = JSON.parse(lockText);
    const installed = readManifest.run(lock, ["packages", "node_modules/@playwright/test", "version"]);
    const inImage = readArg.run(containerfile, "PLAYWRIGHT_VERSION");

    assert.notStrictEqual(installed, undefined, "package-lock.json should contain @playwright/test");
    assert.strictEqual(inImage, installed);
  });
});
