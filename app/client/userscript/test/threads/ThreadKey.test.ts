import assert from "node:assert";
import { describe, it } from "node:test";
import ThreadKey from "../../src/threads/ThreadKey";

describe("ThreadKey", function () {
  const keys = new ThreadKey();
  const location = { kind: "pr" as const, owner: "spike", repo: "demo", number: 1 };

  it("builds a line key", function () {
    const key = keys.build(location, "src/Greeter.ts", { side: "right", number: 3 });

    assert.strictEqual(key, "forgejo-ask:spike/demo:1:src/Greeter.ts:right3");
  });

  it("builds a file key", function () {
    const key = keys.build(location, "src/Greeter.ts", undefined);

    assert.strictEqual(key, "forgejo-ask:spike/demo:1:src/Greeter.ts:file");
  });

  it("builds a PR key", function () {
    const key = keys.build(location, undefined, undefined);

    assert.strictEqual(key, "forgejo-ask:spike/demo:1:pr");
  });

  it("keeps the PR key apart from a file named pr", function () {
    const prKey = keys.build(location, undefined, undefined);
    const fileKey = keys.build(location, "pr", undefined);

    assert.notStrictEqual(prKey, fileKey);
  });

  it("separates the sides of the same line number", function () {
    const left = keys.build(location, "a.ts", { side: "left", number: 3 });
    const right = keys.build(location, "a.ts", { side: "right", number: 3 });

    assert.notStrictEqual(left, right);
  });

  it("builds an orphan key", function () {
    const key = keys.build(location, "src/Greeter.ts", { side: "right", number: 3 }, true);

    assert.strictEqual(key, "forgejo-ask:spike/demo:1:src/Greeter.ts:orphan-right3");
  });

  it("keeps an orphan apart from its line", function () {
    const line = { side: "right" as const, number: 3 };
    const orphanKey = keys.build(location, "a.ts", line, true);
    const lineKey = keys.build(location, "a.ts", line);

    assert.notStrictEqual(orphanKey, lineKey);
  });

  it("prefixes every key of the PR", function () {
    const key = keys.build(location, "a.ts", undefined);
    const prefix = keys.prefix(location);

    assert.ok(key.startsWith(prefix));
  });

  it("does not let PR 1 prefix PR 12", function () {
    const key = keys.build({ ...location, number: 12 }, "a.ts", undefined);
    const prefix = keys.prefix(location);

    assert.ok(!key.startsWith(prefix));
  });

  describe("on a commit page", function () {
    const sha = "23c072256a73d2843b3f915a9aa19aca3071a605";
    const commit = { kind: "commit" as const, owner: "spike", repo: "demo", sha };

    it("builds a line key", function () {
      const key = keys.build(commit, "src/Greeter.ts", { side: "left", number: 3 });

      assert.strictEqual(key, `forgejo-ask:spike/demo:commit:${sha}:src/Greeter.ts:left3`);
    });

    it("builds a file key", function () {
      const key = keys.build(commit, "src/Greeter.ts", undefined);

      assert.strictEqual(key, `forgejo-ask:spike/demo:commit:${sha}:src/Greeter.ts:file`);
    });

    it("builds a whole-commit key", function () {
      const key = keys.build(commit, undefined, undefined);

      assert.strictEqual(key, `forgejo-ask:spike/demo:commit:${sha}:commit`);
    });

    it("keeps the commit key apart from a file named commit", function () {
      const commitKey = keys.build(commit, undefined, undefined);
      const fileKey = keys.build(commit, "commit", undefined);

      assert.notStrictEqual(commitKey, fileKey);
    });

    it("never equals a PR key, even for a file path that copies the commit's part", function () {
      const commitKey = keys.build(commit, "a.ts", undefined);
      const prKey = keys.build(location, `commit:${sha}:a.ts`, undefined);

      assert.notStrictEqual(commitKey, prKey);
    });

    it("shares no prefix with a PR", function () {
      const commitPrefix = keys.prefix(commit);
      const prPrefix = keys.prefix(location);

      assert.deepStrictEqual([commitPrefix.startsWith(prPrefix), prPrefix.startsWith(commitPrefix)], [false, false]);
    });

    it("does not list another commit's threads", function () {
      const key = keys.build({ ...commit, sha: "f765dd9ea203fac22d3ff841abca7f22e21114ee" }, "a.ts", undefined);
      const prefix = keys.prefix(commit);

      assert.ok(!key.startsWith(prefix));
    });
  });

  describe("on a file view", function () {
    const sha = "c22a0ccf30e9fb0415d38b46ede293ca21930c29";
    const file = { kind: "file" as const, owner: "spike", repo: "p11", refKind: "branch" as const, ref: "feat/x", sha, path: "src/a.ts" };

    it("builds a line key from the branch, not the commit", function () {
      const key = keys.build(file, "src/a.ts", { side: "right", number: 12 });

      assert.strictEqual(key, "forgejo-ask:spike/p11:src:branch:feat/x:src/a.ts:right12");
    });

    it("builds a file key", function () {
      const key = keys.build(file, "src/a.ts", undefined);

      assert.strictEqual(key, "forgejo-ask:spike/p11:src:branch:feat/x:src/a.ts:file");
    });

    it("builds an orphan key", function () {
      const key = keys.build(file, "src/a.ts", { side: "right", number: 12 }, true);

      assert.strictEqual(key, "forgejo-ask:spike/p11:src:branch:feat/x:src/a.ts:orphan-right12");
    });

    it("keeps the same key after the branch moved to another commit", function () {
      const before = keys.build(file, "src/a.ts", undefined);
      const after = keys.build({ ...file, sha: "23c072256a73d2843b3f915a9aa19aca3071a605" }, "src/a.ts", undefined);

      assert.strictEqual(before, after);
    });

    it("keeps a tag apart from a branch of the same name", function () {
      const branchKey = keys.build(file, "src/a.ts", undefined);
      const tagKey = keys.build({ ...file, refKind: "tag" }, "src/a.ts", undefined);

      assert.notStrictEqual(branchKey, tagKey);
    });

    it("never equals a commit page's key for the same commit and line", function () {
      const commitView = { ...file, refKind: "commit" as const, ref: sha };
      const line = { side: "right" as const, number: 3 };
      const viewKey = keys.build(commitView, "src/a.ts", line);
      const commitKey = keys.build({ kind: "commit", owner: "spike", repo: "p11", sha }, "src/a.ts", line);

      assert.notStrictEqual(viewKey, commitKey);
    });

    it("prefixes every key of the viewed file", function () {
      const key = keys.build(file, "src/a.ts", { side: "right", number: 1 });

      assert.ok(key.startsWith(keys.prefix(file)));
    });

    it("does not list another file's threads on the same branch", function () {
      const key = keys.build(file, "src/a.tsx", undefined);

      assert.ok(!key.startsWith(keys.prefix(file)));
    });

    it("shares no prefix with a commit page of the same commit", function () {
      const commitPrefix = keys.prefix({ kind: "commit", owner: "spike", repo: "p11", sha });
      const viewPrefix = keys.prefix({ ...file, refKind: "commit", ref: sha });

      assert.deepStrictEqual([commitPrefix.startsWith(viewPrefix), viewPrefix.startsWith(commitPrefix)], [false, false]);
    });
  });
});
