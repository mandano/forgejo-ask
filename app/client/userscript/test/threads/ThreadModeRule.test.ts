import assert from "node:assert";
import { describe, it } from "node:test";
import ThreadModeRule from "../../src/threads/ThreadModeRule";

describe("ThreadModeRule", function () {
  const rule = new ThreadModeRule();

  it("treats a thread with a session as a checkout thread", function () {
    assert.strictEqual(rule.modeFor("0f8fad5b-d9cb-469f-a165-70867728950e"), "checkout");
  });

  it("treats a thread without a session as a diff thread", function () {
    assert.strictEqual(rule.modeFor(undefined), "diff");
  });
});
