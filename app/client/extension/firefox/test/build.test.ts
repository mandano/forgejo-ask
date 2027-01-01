import assert from "node:assert";
import path from "node:path";
import { before, describe, it } from "node:test";
import RunExtensionBuild from "@forgejo-ask/extension/test/build/RunExtensionBuild";

describe("firefox-extension build", function () {
  const workspace = path.join(import.meta.dirname, "..");
  const root = path.join(workspace, "..", "..", "..", "..");
  const script = path.join(workspace, "build.ts");
  const runBuild = new RunExtensionBuild(script);
  let files: Map<string, string>;

  before(function () {
    files = runBuild.run(workspace);
  });

  it("writes every file the manifest and the pages name", function () {
    const names = [...files.keys()].sort();

    assert.deepStrictEqual(names, [
      "LICENSE",
      "LICENSE-EXCEPTION.md",
      "THIRD-PARTY-NOTICES.md",
      "background.js",
      "content.js",
      "icon-128.png",
      "icon-16.png",
      "icon-32.png",
      "icon-48.png",
      "manifest.json",
      "options.css",
      "options.html",
      "options.js",
      "popup.css",
      "popup.html",
      "popup.js",
    ]);
  });

  it("gives the same bytes when it runs from the repository root", function () {
    const fromRoot = runBuild.run(root);
    const differing = [...files].filter(([name, content]) => fromRoot.get(name) !== content).map(([name]) => name);

    assert.deepStrictEqual(differing, []);
  });

  it("holds no path of the machine it was built on", function () {
    const leaking = [...files].filter(([, content]) => Buffer.from(content, "base64").includes(root)).map(([name]) => name);

    assert.deepStrictEqual(leaking, []);
  });
});
