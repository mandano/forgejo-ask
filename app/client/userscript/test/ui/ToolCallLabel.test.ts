import assert from "node:assert";
import { describe, it } from "node:test";
import ToolCallLabel from "../../src/ui/ToolCallLabel";

describe("ToolCallLabel", function () {
  const label = new ToolCallLabel();

  it("counts one call", function () {
    assert.strictEqual(label.summary([{ name: "Read", target: "a.ts" }]), "1 tool call");
  });

  it("counts several calls", function () {
    assert.strictEqual(label.summary([{ name: "Read", target: "a.ts" }, { name: "Read", target: "b.ts" }]), "2 tool calls");
  });

  it("counts the denied calls", function () {
    const calls = [{ name: "Read" as const, target: "a.ts" }, { name: "Read" as const, target: "../.env", denied: true }];

    assert.strictEqual(label.summary(calls), "2 tool calls, 1 denied");
  });

  it("names a read file", function () {
    assert.strictEqual(label.call({ name: "Read", target: "src/a.ts" }), "Read src/a.ts");
  });

  it("names where a search looked", function () {
    assert.strictEqual(label.call({ name: "Grep", target: "Greeter", within: "src" }), "Grep Greeter in src");
  });

  it("marks a denied call", function () {
    assert.strictEqual(label.call({ name: "Read", target: "../.env", denied: true }), "denied: Read ../.env");
  });
});
