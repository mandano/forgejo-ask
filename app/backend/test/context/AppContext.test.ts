import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import AppContext from "../../src/context/AppContext";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateTempDir from "../files/CreateTempDir";
import Logger from "../logging/Logger";
import CreateAppRuntime from "./CreateAppRuntime";

describe("AppContext", function () {
  const temp = new CreateTempDir();
  const createConfig = new CreateBackendConfig();
  const runtime = new CreateAppRuntime().run();
  let started: AppContext | undefined;

  afterEach(async function () {
    await started?.stop();
    started = undefined;
    await temp.remove();
  });

  it("shares one data context", function () {
    const config = createConfig.run();
    const context = new AppContext(config, runtime);

    assert.strictEqual(context.data, context.data);
  });

  it("shares one modes context", function () {
    const config = createConfig.run();
    const context = new AppContext(config, runtime);

    assert.strictEqual(context.modes, context.modes);
  });

  it("shares one cache context", function () {
    const config = createConfig.run();
    const context = new AppContext(config, runtime);

    assert.strictEqual(context.cache, context.cache);
  });

  it("shares one HTTP context", function () {
    const config = createConfig.run();
    const context = new AppContext(config, runtime);

    assert.strictEqual(context.http, context.http);
  });

  it("starts listening on the configured address", async function () {
    const dataDir = await temp.run();
    const config = createConfig.run({ port: 0, dataDir });
    const context = new AppContext(config, runtime);
    started = context;

    const port = await context.start();

    assert.ok(port > 0, `port ${port}`);
  });

  it("logs the enabled modes at startup", async function () {
    const dataDir = await temp.run();
    const config = createConfig.run({ port: 0, dataDir, modes: ["diff", "checkout"], defaultMode: "diff" });
    const logger = new Logger();
    const loggingRuntime = new CreateAppRuntime().run({ logger });
    const context = new AppContext(config, loggingRuntime);
    started = context;

    await context.start();

    assert.ok(logger.infos.includes("modes diff, checkout (default diff), allowed origins http://localhost:3000"), logger.infos.join("\n"));
  });

  it("stops without having started", async function () {
    const config = createConfig.run();
    const context = new AppContext(config, runtime);

    await assert.doesNotReject(context.stop());
  });

  it("says at startup that the audit log is on", async function () {
    const dataDir = await temp.run();
    const config = createConfig.run({ port: 0, dataDir, audit: true });
    const logger = new Logger();
    const loggingRuntime = new CreateAppRuntime().run({ logger });
    const context = new AppContext(config, loggingRuntime);
    started = context;

    await context.start();

    assert.ok(logger.infos.includes("audit log on: targets, sizes, tool calls and outcomes"), logger.infos.join("\n"));
  });
});
