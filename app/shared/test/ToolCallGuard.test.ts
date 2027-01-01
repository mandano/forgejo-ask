import assert from "node:assert";
import { describe, it } from "node:test";
import ToolCallGuard from "../src/ToolCallGuard";

describe("ToolCallGuard", function () {
  const guard = new ToolCallGuard();

  it("accepts a call", function () {
    assert.deepStrictEqual(guard.check({ name: "Read", target: "a.ts" }), { name: "Read", target: "a.ts" });
  });

  it("keeps where a search looked", function () {
    const call = { name: "Grep", target: "x", within: "src" };

    assert.deepStrictEqual(guard.check(call), call);
  });

  it("keeps that a call was denied", function () {
    const call = { name: "Read", target: "../.env", denied: true };

    assert.deepStrictEqual(guard.check(call), call);
  });

  it("drops a malformed folder and flag", function () {
    assert.deepStrictEqual(guard.check({ name: "Glob", target: "*", within: 1, denied: "yes" }), { name: "Glob", target: "*" });
  });

  it("drops unknown properties", function () {
    assert.deepStrictEqual(guard.check({ name: "Read", target: "a.ts", output: "code" }), { name: "Read", target: "a.ts" });
  });

  it("rejects an unknown tool", function () {
    assert.strictEqual(guard.check({ name: "Bash", target: "ls" }), undefined);
  });

  it("rejects a target that isn't a string", function () {
    assert.strictEqual(guard.check({ name: "Read", target: 1 }), undefined);
  });

  it("rejects null", function () {
    assert.strictEqual(guard.check(null), undefined);
  });
});
