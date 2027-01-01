import assert from "node:assert";
import { describe, it } from "node:test";
import AskContext from "../../src/context/AskContext";
import DiffModeContext from "../../src/context/DiffModeContext";
import ModelCatalog from "../../src/models/ModelCatalog";
import ModelRouter from "../../src/models/ModelRouter";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateModelEntry from "../models/CreateModelEntry";
import CreateAppRuntime from "./CreateAppRuntime";

describe("DiffModeContext", function () {
  const runtime = new CreateAppRuntime().run();
  const ask = new AskContext(runtime);

  it("routes each question to its model's streamer", function () {
    const config = new CreateBackendConfig().run();
    const context = new DiffModeContext(config, runtime, ask);

    const streamer = context.streamer();

    assert.ok(streamer instanceof ModelRouter);
  });

  it("builds every model's answerer at once, so a missing key fails at startup", function () {
    const entry = new CreateModelEntry().run({ keyEnv: "OTHER_ANTHROPIC_KEY" });
    const models = new ModelCatalog([entry], entry.id);
    const config = new CreateBackendConfig().run({ models });
    const context = new DiffModeContext(config, runtime, ask);

    assert.throws(() => context.streamer(), /OTHER_ANTHROPIC_KEY must be set/);
  });
});
