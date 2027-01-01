import assert from "node:assert";
import { describe, it } from "node:test";
import ModelSettingChoices from "../../src/settings/ModelSettingChoices";
import ModeLabels from "../../src/ui/ModeLabels";
import ModelLabels from "../../src/ui/ModelLabels";
import OutageLabels from "../../src/ui/OutageLabels";
import CreateCapabilities from "../app/CreateCapabilities";

describe("ModelSettingChoices", function () {
  const outages = new OutageLabels();
  const choices = new ModelSettingChoices(new ModelLabels(outages), new ModeLabels(outages));
  const offered = [CreateCapabilities.OPUS, CreateCapabilities.LOCAL];

  it("names each model with where its data goes", function () {
    const built = choices.build([CreateCapabilities.OPUS], ["diff", "checkout"], []);

    assert.deepStrictEqual(built, [{ id: "opus", label: "Opus (Anthropic API)" }]);
  });

  it("names the enabled modes a model can't answer in", function () {
    const built = choices.build(offered, ["diff", "checkout"], []);

    assert.deepStrictEqual(built[1], { id: "local", label: "Qwen (local, nothing leaves this machine), not for checkout" });
  });

  it("keeps a saved model the backend doesn't list, marked", function () {
    const built = choices.build(offered, ["diff", "checkout"], ["gpt", undefined]);

    assert.deepStrictEqual(built[2], { id: "gpt", label: "gpt (not offered by the backend)" });
  });

  it("lists a saved model the backend lists only once", function () {
    const built = choices.build(offered, ["diff", "checkout"], ["local", "local"]);

    assert.strictEqual(built.length, 2);
  });

  it("lists only the saved models, by id, while the backend is unknown", function () {
    const built = choices.build(undefined, undefined, ["local", undefined, "opus"]);

    assert.deepStrictEqual(built, [
      { id: "local", label: "local" },
      { id: "opus", label: "opus" },
    ]);
  });
});
