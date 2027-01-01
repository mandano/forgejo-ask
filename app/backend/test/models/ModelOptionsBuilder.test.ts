import assert from "node:assert";
import { describe, it } from "node:test";
import ModelCatalog from "../../src/models/ModelCatalog";
import ModelModes from "../../src/models/ModelModes";
import ModelOptionsBuilder from "../../src/models/ModelOptionsBuilder";
import CreateModelEntry from "./CreateModelEntry";

describe("ModelOptionsBuilder", function () {
  const builder = new ModelOptionsBuilder(new ModelModes());

  it("lists id, label, retention and modes of each model", function () {
    const opus = new CreateModelEntry().run({ id: "opus", label: "Opus" });
    const local = new CreateModelEntry().run({
      id: "local",
      label: "Qwen",
      provider: "openai-compatible",
      baseUrl: "http://localhost:11434/v1",
      keyEnv: undefined,
      retention: "local, nothing leaves this machine",
    });
    const catalog = new ModelCatalog([opus, local], "opus");

    const options = builder.build(catalog, ["diff", "checkout"]);

    assert.deepStrictEqual(options, [
      { id: "opus", label: "Opus", retention: "Anthropic API", modes: ["diff", "checkout"] },
      { id: "local", label: "Qwen", retention: "local, nothing leaves this machine", modes: ["diff"] },
    ]);
  });
});
