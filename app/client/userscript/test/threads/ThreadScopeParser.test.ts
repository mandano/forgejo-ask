import assert from "node:assert";
import { describe, it } from "node:test";
import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import ThreadKey from "../../src/threads/ThreadKey";
import ThreadScopeParser from "../../src/threads/ThreadScopeParser";

describe("ThreadScopeParser", function () {
  const parser = new ThreadScopeParser(new RefKindGuard());
  const keys = new ThreadKey();
  const sha = "1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b";

  it("reads a PR line thread's scope", function () {
    const key = keys.build({ kind: "pr", owner: "spike", repo: "demo", number: 12 }, "src/a.ts", { side: "right", number: 3 });

    assert.deepStrictEqual(parser.parse(key), { kind: "pr", owner: "spike", repo: "demo", number: 12 });
  });

  it("reads a whole PR thread's scope", function () {
    const key = keys.build({ kind: "pr", owner: "spike", repo: "demo", number: 12 }, undefined, undefined);

    assert.deepStrictEqual(parser.parse(key), { kind: "pr", owner: "spike", repo: "demo", number: 12 });
  });

  it("reads a commit thread's scope", function () {
    const key = keys.build({ kind: "commit", owner: "spike", repo: "demo", sha }, "src/a.ts", undefined);

    assert.deepStrictEqual(parser.parse(key), { kind: "commit", owner: "spike", repo: "demo", sha });
  });

  it("reads a whole commit thread's scope", function () {
    const key = keys.build({ kind: "commit", owner: "spike", repo: "demo", sha }, undefined, undefined);

    assert.deepStrictEqual(parser.parse(key), { kind: "commit", owner: "spike", repo: "demo", sha });
  });

  it("reads a file view thread's scope with a ref that holds slashes", function () {
    const location = { kind: "file" as const, owner: "spike", repo: "demo", refKind: "branch" as const, ref: "feat/x", sha, path: "src/a.ts" };
    const key = keys.build(location, "src/a.ts", { side: "right", number: 3 });

    assert.deepStrictEqual(parser.parse(key), { kind: "file", owner: "spike", repo: "demo", refKind: "branch", ref: "feat/x" });
  });

  it("reads an orphaned thread's scope", function () {
    const key = keys.build({ kind: "pr", owner: "spike", repo: "demo", number: 1 }, "a.ts", { side: "left", number: 9 }, true);

    assert.deepStrictEqual(parser.parse(key), { kind: "pr", owner: "spike", repo: "demo", number: 1 });
  });

  it("refuses an unknown ref kind", function () {
    assert.strictEqual(parser.parse("forgejo-ask:spike/demo:src:folder:main:a.ts:file"), undefined);
  });

  it("refuses a key outside the thread namespace", function () {
    assert.strictEqual(parser.parse("forgejo-ask-resolve:session-1"), undefined);
  });

  it("refuses a key without a page", function () {
    assert.strictEqual(parser.parse("forgejo-ask:spike/demo:main"), undefined);
  });
});
