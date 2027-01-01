import assert from "node:assert";
import { describe, it } from "node:test";
import type DiffFileDto from "../../src/diff/DiffFileDto";
import HunkLocator from "../../src/diff/HunkLocator";
import UnifiedDiffParser from "../../src/diff/UnifiedDiffParser";
import CreateDiff from "./CreateDiff";

describe("HunkLocator", function () {
  const locator = new HunkLocator();
  const parsed = new UnifiedDiffParser().parse(new CreateDiff().run());
  const greeter: DiffFileDto | undefined = parsed[0];
  if (greeter === undefined) {
    throw new Error("fixture should contain the Greeter file");
  }

  it("finds the hunk of a new-side line", function () {
    assert.match(locator.find(greeter, { side: "right", number: 12 }), /^@@ -10,2 \+11,2 @@/);
  });

  it("finds the hunk of an old-side line", function () {
    assert.match(locator.find(greeter, { side: "left", number: 2 }), /^@@ -1,3 \+1,4 @@/);
  });

  it("excludes the line after the hunk", function () {
    assert.strictEqual(locator.find(greeter, { side: "right", number: 5 }), "");
  });

  it("returns an empty hunk for expanded context", function () {
    assert.strictEqual(locator.find(greeter, { side: "right", number: 8 }), "");
  });
});
