import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "../src/AskModeGuard";

describe("AskModeGuard", function () {
  const guard = new AskModeGuard();

  it("accepts the diff mode", function () {
    assert.strictEqual(guard.check("diff"), "diff");
  });

  it("accepts the checkout mode", function () {
    assert.strictEqual(guard.check("checkout"), "checkout");
  });

  it("rejects the removed working-copy mode", function () {
    assert.strictEqual(guard.check("working-copy"), undefined);
  });

  it("rejects an unknown mode", function () {
    assert.strictEqual(guard.check("agent"), undefined);
  });

  it("rejects a value that is not a string", function () {
    assert.strictEqual(guard.check(1), undefined);
  });
});
