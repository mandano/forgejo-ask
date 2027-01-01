import assert from "node:assert";
import { describe, it } from "node:test";
import DiffPreambleRemover from "../../src/diff/DiffPreambleRemover";

describe("DiffPreambleRemover", function () {
  const remover = new DiffPreambleRemover();
  const files = "diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-a\n+b\n";

  it("keeps a diff that starts with a file", function () {
    assert.strictEqual(remover.remove(files), files);
  });

  it("cuts off a root commit's header", function () {
    const header = "commit f765dd9ea203fac22d3ff841abca7f22e21114ee\nAuthor: spike <spike@example.com>\nDate:   Mon Dec 21 08:40:00 2026 +0100\n\n    Initial commit\n\n";

    assert.strictEqual(remover.remove(`${header}${files}`), files);
  });

  it("keeps a message line that only mentions diff --git", function () {
    const header = "commit f765dd9\n\n    Explain why diff --git a/x matters\n\n";

    assert.strictEqual(remover.remove(`${header}${files}`), files);
  });

  it("leaves nothing when there is no file", function () {
    assert.strictEqual(remover.remove("commit f765dd9\n\n    Empty\n"), "");
  });
});
