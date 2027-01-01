import assert from "node:assert";
import { describe, it } from "node:test";
import SystemClock from "../src/SystemClock";

describe("SystemClock", function () {
  it("returns the current time", function () {
    const before = Date.now();

    const now = new SystemClock().now();

    assert.ok(now.getTime() >= before);
  });
});
