import assert from "node:assert";
import path from "node:path";
import { describe, it } from "node:test";
import FileSystem from "../src/FileSystem";
import IsVersionRelevantFile from "../src/IsVersionRelevantFile";
import ListLibraries from "../src/ListLibraries";
import ListWorkspaces from "../src/ListWorkspaces";
import MatchChangedFilePatterns from "./MatchChangedFilePatterns";
import ReadChangesetConfig from "./ReadChangesetConfig";

// `.changeset/config.json` repeats two decisions the versioning code makes; these tests fail when
// the copies drift apart.
describe("the repository's .changeset/config.json", function () {
  const rootDir = path.join(import.meta.dirname, "..", "..", "..", "..");
  const fileSystem = new FileSystem();
  const readChangesetConfig = new ReadChangesetConfig(rootDir, fileSystem);
  const config = readChangesetConfig.run();

  it("ignores exactly the libraries", function () {
    const listWorkspaces = new ListWorkspaces(rootDir, fileSystem);
    const workspaces = listWorkspaces.run();
    const listLibraries = new ListLibraries(workspaces);
    const libraries = listLibraries.run();
    const expected = [...libraries].sort();
    const ignored = [...config.ignore].sort();

    assert.deepStrictEqual(ignored, expected);
  });

  it("has changedFilePatterns that agree with IsVersionRelevantFile", function () {
    const isVersionRelevantFile = new IsVersionRelevantFile();
    const matchChangedFilePatterns = new MatchChangedFilePatterns(config.changedFilePatterns);
    const paths = [
      "src/main.ts",
      "src/deep/folder/Thing.ts",
      "src/styles.css",
      "package.json",
      "build.ts",
      "src/Thing.test.ts",
      "src/Thing.test.integration.ts",
      "src/Notes.md",
      "src/test/Double.ts",
      "src/node_modules/x/index.js",
      "test/Thing.test.ts",
      "test/CreateThing.ts",
      "Readme.md",
      "tsconfig.json",
      "dist/forgejo-ask.user.js",
      "src/package.json",
      "src/build.ts",
    ];
    const found: Record<string, boolean> = {};
    const expected: Record<string, boolean> = {};
    for (const file of paths) {
      found[file] = matchChangedFilePatterns.run(file);
      expected[file] = isVersionRelevantFile.run(file);
    }

    assert.deepStrictEqual(found, expected);
  });
});
