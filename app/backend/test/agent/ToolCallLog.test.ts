import assert from "node:assert";
import { describe, it } from "node:test";
import ToolCallLog from "../../src/agent/ToolCallLog";

describe("ToolCallLog", function () {
  it("returns the calls in the order they were added", function () {
    const log = new ToolCallLog();
    log.add({ name: "Glob", target: "*.ts" });
    log.add({ name: "Read", target: "a.ts" });

    assert.deepStrictEqual(log.drain(), [
      { name: "Glob", target: "*.ts" },
      { name: "Read", target: "a.ts" },
    ]);
  });

  it("returns each call only once", function () {
    const log = new ToolCallLog();
    log.add({ name: "Read", target: "a.ts" });
    log.drain();

    assert.deepStrictEqual(log.drain(), []);
  });
});
