import assert from "node:assert";
import { describe, it } from "node:test";
import ModelModes from "../../src/models/ModelModes";
import CreateModelEntry from "./CreateModelEntry";

describe("ModelModes", function () {
  const modes = new ModelModes();
  const opus = new CreateModelEntry().run({ id: "opus" });
  const local = new CreateModelEntry().run({ id: "local", provider: "openai-compatible" });

  it("lets an anthropic model serve an agent mode", function () {
    assert.strictEqual(modes.serves(opus, "checkout"), true);
  });

  it("lets an openai-compatible model serve diff", function () {
    assert.strictEqual(modes.serves(local, "diff"), true);
  });

  it("keeps an openai-compatible model from an agent mode", function () {
    assert.strictEqual(modes.serves(local, "working-copy"), false);
  });

  it("lists the enabled modes an anthropic model serves, in order", function () {
    assert.deepStrictEqual(modes.of(opus, ["checkout", "diff", "working-copy"]), ["checkout", "diff", "working-copy"]);
  });

  it("lists only diff for an openai-compatible model", function () {
    assert.deepStrictEqual(modes.of(local, ["checkout", "diff"]), ["diff"]);
  });

  it("lists no mode for an openai-compatible model when diff is off", function () {
    assert.deepStrictEqual(modes.of(local, ["checkout"]), []);
  });
});
