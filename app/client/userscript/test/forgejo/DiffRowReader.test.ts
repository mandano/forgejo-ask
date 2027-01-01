import assert from "node:assert";
import { describe, it } from "node:test";
import DiffRowReader from "../../src/forgejo/DiffRowReader";
import CreateDiffPage from "./CreateDiffPage";

describe("DiffRowReader", function () {
  const reader = new DiffRowReader();
  const document = new CreateDiffPage().run();

  function cell(selector: string): Element {
    const element = document.querySelector(selector);
    if (element === null) {
      assert.fail(`fixture has no ${selector}`);
    }
    return element;
  }

  it("reads a context line in unified view as the new side", function () {
    const target = reader.lineTarget(cell("#diff-a tr[data-line-type=same] td.lines-code"));

    assert.deepStrictEqual(target, { filePath: "src/Greeter.ts", line: { side: "right", number: 1 } });
  });

  it("reads a deleted line in unified view as the old side", function () {
    const target = reader.lineTarget(cell("#diff-a tr[data-line-type=del] td.lines-code"));

    assert.deepStrictEqual(target, { filePath: "src/Greeter.ts", line: { side: "left", number: 2 } });
  });

  it("reads an added line in unified view", function () {
    const target = reader.lineTarget(cell("#diff-a tr[data-line-type=add] td.lines-code"));

    assert.deepStrictEqual(target, { filePath: "src/Greeter.ts", line: { side: "right", number: 2 } });
  });

  it("skips the hunk header row", function () {
    assert.strictEqual(reader.lineTarget(cell("#diff-a tr[data-line-type=tag] td.lines-code")), undefined);
  });

  it("takes the side from the old cell in split view", function () {
    const target = reader.lineTarget(cell("#diff-b tr[data-line-type=del] td.lines-code-old"));

    assert.deepStrictEqual(target, { filePath: "src/config.json", line: { side: "left", number: 5 } });
  });

  it("takes the side from the new cell in split view", function () {
    const target = reader.lineTarget(cell("#diff-b tr[data-line-type=del] td.lines-code-new"));

    assert.deepStrictEqual(target, { filePath: "src/config.json", line: { side: "right", number: 6 } });
  });

  it("skips the empty side of a split row", function () {
    assert.strictEqual(reader.lineTarget(cell("#diff-b tr[data-line-type=add] td.lines-code-old")), undefined);
  });

  it("reads a file target from the file box", function () {
    assert.deepStrictEqual(reader.fileTarget(cell("#diff-b")), { filePath: "src/config.json" });
  });
});
