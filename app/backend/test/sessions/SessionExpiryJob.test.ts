import assert from "node:assert";
import { describe, it } from "node:test";
import SessionExpiryJob from "../../src/sessions/SessionExpiryJob";
import Logger from "../logging/Logger";
import SessionExpiry from "./SessionExpiry";

describe("SessionExpiryJob", function () {
  it("sweeps once per run", async function () {
    const expiry = new SessionExpiry();

    await new SessionExpiryJob(expiry, new Logger()).run();

    assert.strictEqual(expiry.sweeps, 1);
  });

  it("logs how many sessions it deleted", async function () {
    const logger = new Logger();

    await new SessionExpiryJob(new SessionExpiry(2), logger).run();

    assert.deepStrictEqual(logger.infos, ["deleted 2 expired agent session(s)"]);
  });

  it("logs nothing when nothing expired", async function () {
    const logger = new Logger();

    await new SessionExpiryJob(new SessionExpiry(0), logger).run();

    assert.deepStrictEqual(logger.infos, []);
  });

  it("logs only the name of a failure", async function () {
    const logger = new Logger();

    await new SessionExpiryJob(new SessionExpiry(0, new TypeError("/data/sessions/secret")), logger).run();

    assert.deepStrictEqual(logger.errors, ["agent session expiry failed with TypeError"]);
  });
});
