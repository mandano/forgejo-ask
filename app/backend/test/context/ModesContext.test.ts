import assert from "node:assert";
import { describe, it } from "node:test";
import ModeRouter from "../../src/ask/ModeRouter";
import AuditingAskStreamer from "../../src/audit/AuditingAskStreamer";
import DataContext from "../../src/context/DataContext";
import ModesContext from "../../src/context/ModesContext";
import ModelCatalog from "../../src/models/ModelCatalog";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateModelEntry from "../models/CreateModelEntry";
import CreateAppRuntime from "./CreateAppRuntime";

describe("ModesContext", function () {
  const runtime = new CreateAppRuntime().run();
  // Only the diff mode answers with an openai-compatible model, and it builds its answerers at
  // once. This model's key variable is never set, so building it throws, which shows whether the
  // diff mode was wired.
  const claude = new CreateModelEntry().run();
  const local = new CreateModelEntry().run({
    id: "local",
    provider: "openai-compatible",
    effort: undefined,
    baseUrl: "http://localhost:11434/v1",
    keyEnv: "UNSET_LOCAL_KEY",
  });
  const models = new ModelCatalog([claude, local], claude.id);

  it("builds the mode router once", function () {
    const config = new CreateBackendConfig().run();
    const data = new DataContext(config, runtime);
    const context = new ModesContext(config, runtime, data);

    assert.strictEqual(context.streamer, context.streamer);
  });

  it("wires the diff mode when it is enabled", function () {
    const config = new CreateBackendConfig().run({ models, modes: ["diff", "checkout"] });
    const data = new DataContext(config, runtime);
    const context = new ModesContext(config, runtime, data);

    assert.throws(() => context.streamer, /UNSET_LOCAL_KEY must be set/);
  });

  it("leaves a disabled mode unwired, so it needs none of its credentials", function () {
    const config = new CreateBackendConfig().run({ models, modes: ["checkout"], defaultMode: "checkout" });
    const data = new DataContext(config, runtime);
    const context = new ModesContext(config, runtime, data);

    assert.doesNotThrow(() => context.streamer);
  });

  it("audits the questions when the audit log is on", function () {
    const config = new CreateBackendConfig().run({ audit: true });
    const data = new DataContext(config, runtime);
    const context = new ModesContext(config, runtime, data);

    assert.ok(context.streamer instanceof AuditingAskStreamer);
  });

  it("audits nothing by default", function () {
    const config = new CreateBackendConfig().run();
    const data = new DataContext(config, runtime);
    const context = new ModesContext(config, runtime, data);

    assert.ok(context.streamer instanceof ModeRouter);
  });
});
