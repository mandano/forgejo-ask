import assert from "node:assert";
import { describe, it } from "node:test";
import AgentModeContext from "../../src/context/AgentModeContext";
import AskContext from "../../src/context/AskContext";
import CheckoutModeContext from "../../src/context/CheckoutModeContext";
import DataContext from "../../src/context/DataContext";
import ModelRouter from "../../src/models/ModelRouter";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateAppRuntime from "./CreateAppRuntime";

describe("CheckoutModeContext", function () {
  it("routes each question to its model's streamer", function () {
    const config = new CreateBackendConfig().run();
    const runtime = new CreateAppRuntime().run();
    const data = new DataContext(config, runtime);
    const ask = new AskContext(runtime);
    const agent = new AgentModeContext(config, runtime, data, ask);
    const context = new CheckoutModeContext(data, ask, agent);

    const streamer = context.streamer();

    assert.ok(streamer instanceof ModelRouter);
  });
});
