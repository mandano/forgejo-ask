import assert from "node:assert";
import { describe, it } from "node:test";
import AskTargetLabel from "../../src/ui/AskTargetLabel";
import PageProfiles from "../../src/ui/PageProfiles";

describe("AskTargetLabel", function () {
  const label = new AskTargetLabel(PageProfiles.PR);

  it("names a new-side line", function () {
    assert.strictEqual(label.format({ filePath: "a.ts", line: { side: "right", number: 4 } }), "a.ts · line 4 (new)");
  });

  it("names an old-side line", function () {
    assert.strictEqual(label.format({ filePath: "a.ts", line: { side: "left", number: 4 } }), "a.ts · line 4 (old)");
  });

  it("says that an orphan's line is gone", function () {
    const target = { filePath: "a.ts", line: { side: "right" as const, number: 4 }, orphaned: true };

    assert.strictEqual(label.format(target), "a.ts · line 4 (new) · line no longer in the diff");
  });

  it("names a file", function () {
    assert.strictEqual(label.format({ filePath: "a.ts" }), "a.ts · whole file");
  });

  it("names the whole PR", function () {
    assert.strictEqual(label.format({}), "Whole pull request");
  });

  it("names the whole commit on a commit page", function () {
    const commitLabel = new AskTargetLabel(PageProfiles.COMMIT);

    assert.strictEqual(commitLabel.format({}), "Whole commit");
  });

  it("names a line of a file view without a side", function () {
    const fileLabel = new AskTargetLabel(PageProfiles.FILE);

    assert.strictEqual(fileLabel.format({ filePath: "a.ts", line: { side: "right", number: 4 } }), "a.ts · line 4");
  });

  it("says that an orphan's line is no longer in the viewed file", function () {
    const fileLabel = new AskTargetLabel(PageProfiles.FILE);
    const target = { filePath: "a.ts", line: { side: "right" as const, number: 4 }, orphaned: true };

    assert.strictEqual(fileLabel.format(target), "a.ts · line 4 · line no longer in the file");
  });
});
