import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import CacheContext from "../../src/context/CacheContext";
import DataContext from "../../src/context/DataContext";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateTempDir from "../files/CreateTempDir";
import Logger from "../logging/Logger";
import CreateAppRuntime from "./CreateAppRuntime";

describe("CacheContext", function () {
  const temp = new CreateTempDir();
  const config = new CreateBackendConfig().run();
  const runtime = new CreateAppRuntime().run();

  afterEach(async function () {
    await temp.remove();
  });

  it("shares one clearer", function () {
    const data = new DataContext(config, runtime);
    const context = new CacheContext(config, runtime, data);

    assert.strictEqual(context.clearer, context.clearer);
  });

  it("builds the expiry job once", function () {
    const data = new DataContext(config, runtime);
    const context = new CacheContext(config, runtime, data);

    assert.strictEqual(context.expiryJob, context.expiryJob);
  });

  it("runs the expiry job on an empty data folder without an error", async function () {
    const dataDir = await temp.run();
    const emptyConfig = new CreateBackendConfig().run({ dataDir });
    const logger = new Logger();
    const quietRuntime = new CreateAppRuntime().run({ logger });
    const data = new DataContext(emptyConfig, quietRuntime);
    const context = new CacheContext(emptyConfig, quietRuntime, data);

    await context.expiryJob.run();

    assert.deepStrictEqual(logger.errors, []);
  });
});
