import assert from "node:assert";
import { describe, it } from "node:test";
import AskContext from "../../src/context/AskContext";
import CreateAppRuntime from "./CreateAppRuntime";

describe("AskContext", function () {
  const runtime = new CreateAppRuntime().run();

  it("shares one context formatter", function () {
    const context = new AskContext(runtime);

    assert.strictEqual(context.formatter, context.formatter);
  });

  it("shares one agent prompt builder", function () {
    const context = new AskContext(runtime);

    assert.strictEqual(context.agentPrompts, context.agentPrompts);
  });

  it("shares one error event factory", function () {
    const context = new AskContext(runtime);

    assert.strictEqual(context.errors, context.errors);
  });
});
