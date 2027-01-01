import assert from "node:assert";
import { describe, it } from "node:test";
import type DiffFileDto from "../../src/diff/DiffFileDto";
import UnifiedDiffParser from "../../src/diff/UnifiedDiffParser";
import CreateDiff from "./CreateDiff";

describe("UnifiedDiffParser", function () {
  const parser = new UnifiedDiffParser();
  const files = parser.parse(new CreateDiff().run());

  function fileAt(index: number): DiffFileDto {
    const file = files[index];
    if (file === undefined) {
      assert.fail(`file ${index} should exist`);
    }
    return file;
  }

  it("finds every file", function () {
    assert.strictEqual(files.length, 2);
  });

  it("reads the paths of a modified file", function () {
    const file = fileAt(0);

    assert.deepStrictEqual([file.oldPath, file.newPath], ["src/Greeter.ts", "src/Greeter.ts"]);
  });

  it("has no old path for an added file", function () {
    const file = fileAt(1);

    assert.deepStrictEqual([file.oldPath, file.newPath], [undefined, "src/config.json"]);
  });

  it("splits the hunks", function () {
    const file = fileAt(0);

    assert.strictEqual(file.hunks.length, 2);
  });

  it("reads the hunk ranges", function () {
    const hunk = fileAt(0).hunks[1];
    if (hunk === undefined) {
      assert.fail("second hunk should exist");
    }

    assert.deepStrictEqual([hunk.oldStart, hunk.oldCount, hunk.newStart, hunk.newCount], [10, 2, 11, 2]);
  });

  it("defaults a missing count to one", function () {
    const hunk = fileAt(1).hunks[0];
    if (hunk === undefined) {
      assert.fail("hunk should exist");
    }

    assert.deepStrictEqual([hunk.newStart, hunk.newCount], [1, 1]);
  });

  it("keeps the hunk text with its header", function () {
    const hunk = fileAt(0).hunks[1];
    if (hunk === undefined) {
      assert.fail("second hunk should exist");
    }

    assert.strictEqual(hunk.text, "@@ -10,2 +11,2 @@ class Greeter\n-old\n+new\n same");
  });

  it("keeps the whole file section", function () {
    const file = fileAt(1);

    assert.match(file.text, /^diff --git a\/src\/config.json[\s\S]*\+\{"greeting": "hi"\}$/);
  });

  it("treats a deleted line starting with dashes as hunk content", function () {
    const diff = "diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n--- not a marker\n+new\n";

    const parsed = parser.parse(diff);

    const file = parsed[0];
    if (file === undefined) {
      assert.fail("file should exist");
    }
    assert.strictEqual(file.oldPath, "x");
  });

  it("returns nothing for an empty diff", function () {
    assert.deepStrictEqual(parser.parse(""), []);
  });
});
