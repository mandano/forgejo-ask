import assert from "node:assert";
import { describe, it } from "node:test";
import FileViewRowReader from "../../src/forgejo/FileViewRowReader";
import CreateFileViewPage from "./CreateFileViewPage";

describe("FileViewRowReader", function () {
  const reader = new FileViewRowReader("src/lib/math.ts");

  function box(content: string): Element {
    const page = new CreateFileViewPage().run(CreateFileViewPage.BRANCH_ACTIONS, content);
    const found = page.querySelector(".non-diff-file-content");
    if (found === null) {
      assert.fail("fixture has no file box");
    }
    return found;
  }

  function cell(number: number): Element {
    const found = box(CreateFileViewPage.CODE).querySelector(`td[rel="L${number}"]`);
    if (found === null) {
      assert.fail(`fixture has no line ${number}`);
    }
    return found;
  }

  it("reads a line on the right side", function () {
    assert.deepStrictEqual(reader.lineTarget(cell(2)), { filePath: "src/lib/math.ts", line: { side: "right", number: 2 } });
  });

  it("reads the line that holds Forgejo's line menu", function () {
    assert.deepStrictEqual(reader.lineTarget(cell(3)), { filePath: "src/lib/math.ts", line: { side: "right", number: 3 } });
  });

  it("reads no line from the row of a file too large to show", function () {
    const found = box(CreateFileViewPage.TOO_LARGE).querySelector("td");
    if (found === null) {
      assert.fail("fixture has no cell");
    }

    assert.strictEqual(reader.lineTarget(found), undefined);
  });

  it("reads the file of code", function () {
    assert.deepStrictEqual(reader.fileTarget(box(CreateFileViewPage.CODE)), { filePath: "src/lib/math.ts" });
  });

  it("reads the file of rendered Markdown", function () {
    assert.deepStrictEqual(reader.fileTarget(box(CreateFileViewPage.MARKDOWN)), { filePath: "src/lib/math.ts" });
  });

  it("reads the file of a file too large to show", function () {
    assert.deepStrictEqual(reader.fileTarget(box(CreateFileViewPage.TOO_LARGE)), { filePath: "src/lib/math.ts" });
  });

  it("reads no file from an image", function () {
    assert.strictEqual(reader.fileTarget(box(CreateFileViewPage.IMAGE)), undefined);
  });
});
