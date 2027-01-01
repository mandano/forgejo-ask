import assert from "node:assert";
import path from "node:path";
import { before, describe, it } from "node:test";
import BuildUserscript from "./BuildUserscript";

// Users rebuild a release from its tag and compare the checksum (Readme, "Verify it yourself"), so
// the file may depend on the checkout's content only, not on where it lies or how the build is run.
// The comparisons use `assert.ok`: a failing strictEqual would print a diff of two whole bundles.
describe("userscript build", function () {
  const workspace = path.join(import.meta.dirname, "..");
  const root = path.join(workspace, "..", "..", "..");
  const buildUserscript = new BuildUserscript();
  const matchLine = /^\/\/ @match .*$/gm;
  const updateLine = /^\/\/ @(?:updateURL|downloadURL) .*$/gm;
  const noSite = [
    "// @match        https://forgejo.invalid/*/*/pulls/*/files*",
    "// @match        https://forgejo.invalid/*/*/pulls/*/commits/*",
    "// @match        https://forgejo.invalid/*/*/commit/*",
    "// @match        https://forgejo.invalid/*/*/src/*",
  ];
  let built: string;

  before(function () {
    built = buildUserscript.run(workspace);
  });

  it("gives the same bytes when it runs again", function () {
    const again = buildUserscript.run(workspace);

    assert.ok(again === built, "two builds of the same checkout differ");
  });

  it("gives the same bytes when it runs from the repository root", function () {
    const fromRoot = buildUserscript.run(root);

    assert.ok(fromRoot === built, "the build depends on the folder it is run from");
  });

  it("matches only a host that can't exist by default", function () {
    const matchLines = built.match(matchLine);

    assert.deepStrictEqual(matchLines, noSite);
  });

  it("explains after the header how to add a site, when no site is built in", function () {
    const headerEnd = built.indexOf("// ==/UserScript==");
    const body = built.slice(headerEnd);

    assert.ok(body.includes("//   https://forgejo.invalid/*/*/pulls/*/files*\n"), "the build doesn't name the patterns to add");
  });

  it("leaves that explanation out when sites are built in", function () {
    const own = buildUserscript.run(workspace, "https://git.example.org/*/*/src/*");

    assert.ok(!own.includes("forgejo.invalid"), "the build still names the placeholder host");
  });

  it("keeps the default for a blank FORGEJO_ASK_MATCH, since a script without a match runs everywhere", function () {
    const blank = buildUserscript.run(workspace, " , ");
    const matchLines = blank.match(matchLine);

    assert.deepStrictEqual(matchLines, noSite);
  });

  it("replaces the default with the pages of FORGEJO_ASK_MATCH", function () {
    const own = buildUserscript.run(workspace, "https://git.example.org/*/*/commit/*, https://git.example.org/*/*/src/*");
    const matchLines = own.match(matchLine);

    assert.deepStrictEqual(matchLines, [
      "// @match        https://git.example.org/*/*/commit/*",
      "// @match        https://git.example.org/*/*/src/*",
    ]);
  });

  it("keeps the namespace, since managers treat another one as a different script", function () {
    const namespaceLines = built.match(/^\/\/ @namespace .*$/gm);

    assert.deepStrictEqual(namespaceLines, ["// @namespace    https://github.com/mandano/forgejo-ask"]);
  });

  it("names no address for updates, since no userscript is released", function () {
    const updateLines = built.match(updateLine);

    assert.strictEqual(updateLines, null);
  });

  it("holds no path of the machine it was built on", function () {
    assert.ok(!built.includes(root), "the build contains the checkout's absolute path");
  });
});
