import assert from "node:assert";
import { describe, it } from "node:test";
import RepoCacheExpiryJob from "../../src/cache/RepoCacheExpiryJob";
import Logger from "../logging/Logger";
import RepoCacheExpiry from "./RepoCacheExpiry";

describe("RepoCacheExpiryJob", function () {
  it("sweeps once per run", async function () {
    const expiry = new RepoCacheExpiry();

    await new RepoCacheExpiryJob(expiry, new Logger()).run();

    assert.strictEqual(expiry.sweeps, 1);
  });

  it("logs how many clones it deleted", async function () {
    const logger = new Logger();

    await new RepoCacheExpiryJob(new RepoCacheExpiry(2), logger).run();

    assert.deepStrictEqual(logger.infos, ["deleted 2 expired repository cache(s)"]);
  });

  it("logs nothing when nothing expired", async function () {
    const logger = new Logger();

    await new RepoCacheExpiryJob(new RepoCacheExpiry(0), logger).run();

    assert.deepStrictEqual(logger.infos, []);
  });

  it("logs only the name of a failure", async function () {
    const logger = new Logger();

    await new RepoCacheExpiryJob(new RepoCacheExpiry(0, new TypeError("/data/repos/secret")), logger).run();

    assert.deepStrictEqual(logger.errors, ["repository cache expiry failed with TypeError"]);
  });
});
