import assert from "node:assert";
import { describe, it } from "node:test";
import ReadManifestString from "./ReadManifestString";
import ReadRepositoryFile from "./ReadRepositoryFile";

// The release writes package-lock.json with whatever npm runs it: the CI image's in the workflow,
// the developer's in the post-merge hook. Two npm versions flip lockfile flags on every release,
// so the root package.json pins the npm of the CI image exactly and
// .npmrc makes npm refuse any other. When the image's npm changes, `npm ci` in CI fails with
// EBADENGINE until engines.npm names the new version.
describe("npm version", function () {
  const files = new ReadRepositoryFile();
  const readManifest = new ReadManifestString();
  const manifestText = files.run("package.json");
  const manifest: unknown = JSON.parse(manifestText);

  it("package.json engines pin one exact npm version", function () {
    const engine = readManifest.run(manifest, ["engines", "npm"]);

    assert.match(String(engine), /^\d+\.\d+\.\d+$/);
  });

  it("package-lock.json has the same npm pin as package.json", function () {
    const lockText = files.run("package-lock.json");
    const lock: unknown = JSON.parse(lockText);
    const locked = readManifest.run(lock, ["packages", "", "engines", "npm"]);
    const engine = readManifest.run(manifest, ["engines", "npm"]);

    assert.strictEqual(locked, engine);
  });

  it(".npmrc makes npm enforce the engines", function () {
    const npmrc = files.run(".npmrc");
    const lines = npmrc.split("\n");
    const settings = lines.map(function (line) {
      return line.trim();
    });

    assert.ok(settings.includes("engine-strict=true"), ".npmrc should set engine-strict=true");
  });
});
