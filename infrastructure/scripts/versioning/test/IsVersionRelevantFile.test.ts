import assert from "node:assert";
import { describe, it } from "node:test";
import IsVersionRelevantFile from "../src/IsVersionRelevantFile";

describe("IsVersionRelevantFile", function () {
  const isVersionRelevantFile = new IsVersionRelevantFile();

  it("keeps a source file below src/", function () {
    assert.strictEqual(isVersionRelevantFile.run("src/http/AskServer.ts"), true);
  });

  it("keeps the workspace's own package.json", function () {
    assert.strictEqual(isVersionRelevantFile.run("package.json"), true);
  });

  it("keeps the workspace's build.ts", function () {
    assert.strictEqual(isVersionRelevantFile.run("build.ts"), true);
  });

  it("drops a build.ts in a subfolder outside src/", function () {
    assert.strictEqual(isVersionRelevantFile.run("scripts/build.ts"), false);
  });

  it("drops a file outside src/", function () {
    assert.strictEqual(isVersionRelevantFile.run("Containerfile"), false);
  });

  it("drops the workspace's package-lock.json", function () {
    assert.strictEqual(isVersionRelevantFile.run("package-lock.json"), false);
  });

  it("drops a file in the workspace's test/ folder", function () {
    assert.strictEqual(isVersionRelevantFile.run("test/http/AskServer.test.ts"), false);
  });

  it("drops a test folder below src/", function () {
    assert.strictEqual(isVersionRelevantFile.run("src/test/Fixture.ts"), false);
  });

  it("drops a *.test.ts file below src/", function () {
    assert.strictEqual(isVersionRelevantFile.run("src/AskServer.test.ts"), false);
  });

  it("drops a *.test.integration.ts file below src/", function () {
    assert.strictEqual(isVersionRelevantFile.run("src/AskServer.test.integration.ts"), false);
  });

  it("drops a Markdown file below src/", function () {
    assert.strictEqual(isVersionRelevantFile.run("src/README.md"), false);
  });

  it("drops a file in node_modules below src/", function () {
    assert.strictEqual(isVersionRelevantFile.run("src/node_modules/x/index.js"), false);
  });
});
