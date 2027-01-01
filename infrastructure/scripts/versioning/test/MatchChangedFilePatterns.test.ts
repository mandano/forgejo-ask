import assert from "node:assert";
import { describe, it } from "node:test";
import MatchChangedFilePatterns from "./MatchChangedFilePatterns";

describe("MatchChangedFilePatterns", function () {
  it("matches a path that a plain pattern matches", function () {
    const match = new MatchChangedFilePatterns(["src/**"]);

    assert.strictEqual(match.run("src/a/b.ts"), true);
  });

  it("doesn't match a path that no plain pattern matches", function () {
    const match = new MatchChangedFilePatterns(["src/**"]);

    assert.strictEqual(match.run("test/a.ts"), false);
  });

  it("drops a path that a later negated pattern matches", function () {
    const match = new MatchChangedFilePatterns(["src/**", "!**/*.md"]);

    assert.strictEqual(match.run("src/Notes.md"), false);
  });

  it("keeps a path that no negated pattern matches", function () {
    const match = new MatchChangedFilePatterns(["src/**", "!**/*.md"]);

    assert.strictEqual(match.run("src/main.ts"), true);
  });

  it("ignores a negated pattern that comes before the plain one", function () {
    const match = new MatchChangedFilePatterns(["!**/*.md", "src/**"]);

    assert.strictEqual(match.run("src/Notes.md"), true);
  });
});
