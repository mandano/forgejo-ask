import assert from "node:assert";
import { describe, it } from "node:test";
import DiffSideLines from "../../src/diff/DiffSideLines";
import UnifiedDiffParser from "../../src/diff/UnifiedDiffParser";
import CreateDiff from "./CreateDiff";

describe("DiffSideLines", function () {
  const parser = new UnifiedDiffParser();
  const [greeter] = parser.parse(new CreateDiff().run());
  const sides = new DiffSideLines();

  it("numbers context and added lines on the new side", function () {
    if (greeter === undefined) {
      assert.fail("diff should have a first file");
    }

    const lines = sides.of(greeter, "right");

    assert.deepStrictEqual(
      [...lines],
      [
        [1, "export default class Greeter {"],
        [2, "  greet(name: string) {"],
        [3, "    // greets"],
        [4, "    return 1;"],
        [11, "new"],
        [12, "same"],
      ],
    );
  });

  it("numbers context and deleted lines on the old side", function () {
    if (greeter === undefined) {
      assert.fail("diff should have a first file");
    }

    const lines = sides.of(greeter, "left");

    assert.deepStrictEqual(
      [...lines],
      [
        [1, "export default class Greeter {"],
        [2, "  greet() {"],
        [3, "    return 1;"],
        [10, "old"],
        [11, "same"],
      ],
    );
  });

  it("skips the no-newline marker", function () {
    const diff = ["diff --git a/a.ts b/a.ts", "--- a/a.ts", "+++ b/a.ts", "@@ -1 +1 @@", "-a", "\\ No newline at end of file", "+b", ""].join("\n");
    const [file] = parser.parse(diff);
    if (file === undefined) {
      assert.fail("diff should have a file");
    }

    const lines = sides.of(file, "right");

    assert.deepStrictEqual([...lines], [[1, "b"]]);
  });
});
